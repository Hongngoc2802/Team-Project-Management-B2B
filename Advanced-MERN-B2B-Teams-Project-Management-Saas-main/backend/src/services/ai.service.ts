import { config } from "../config/app.config";
import {
  BadRequestException,
  InternalServerException,
  NotFoundException,
} from "../utils/appError";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import WorkspaceModel from "../models/workspace.model";
import MemberModel from "../models/member.model";
import {
  TaskPriorityEnum,
  TaskStatusEnum,
} from "../enums/task.enum";

type ChatTurn = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `You are TeamSync's in-product AI assistant. You help workspace owners,
admins and members understand their projects and tasks, draft task descriptions,
summarize progress, suggest next steps, and answer general PM questions.

Rules:
- Be concise. Prefer bullet lists over long paragraphs.
- Only use the workspace context that is provided to you. If the answer needs
  data you do not have, say so and suggest where the user can look.
- Never invent task IDs, member names, or project names that are not in the
  context block.
- When the user asks for a plan, return a numbered list of actionable steps.
- Never mention that you are Gemini or the underlying model.`;

const TASK_STATUSES = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];

const isAIEnabled = () => Boolean(config.GEMINI_API_KEY);

/**
 * Build a small markdown context block summarising the workspace so the model
 * can answer questions like "what's overdue in Acme Corp?" without us having
 * to ship every task into the prompt.
 */
const buildWorkspaceContext = async (
  workspaceId: string | undefined
): Promise<string> => {
  if (!workspaceId) return "";

  const workspace = await WorkspaceModel.findById(workspaceId).lean();
  if (!workspace) return "";

  const [projects, statusCounts, totalTasks, overdueTasks] = await Promise.all([
    ProjectModel.find({ workspace: workspace._id })
      .select("name emoji description")
      .limit(20)
      .lean(),
    TaskModel.aggregate([
      { $match: { workspace: workspace._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    TaskModel.countDocuments({ workspace: workspace._id }),
    TaskModel.countDocuments({
      workspace: workspace._id,
      dueDate: { $lt: new Date() },
      status: { $ne: "DONE" },
    }),
  ]);

  const statusMap = new Map<string, number>(
    statusCounts.map((s: any) => [s._id, s.count])
  );
  const statusLine = TASK_STATUSES
    .map((st) => `${st}=${statusMap.get(st) ?? 0}`)
    .join(", ");

  const projectLines = projects
    .map((p) => `  - ${p.emoji} ${p.name}${p.description ? ` — ${p.description}` : ""}`)
    .join("\n");

  return [
    `## Workspace context`,
    `Workspace: ${workspace.name}`,
    workspace.description ? `Description: ${workspace.description}` : "",
    `Total tasks: ${totalTasks} (overdue & not done: ${overdueTasks})`,
    `Status breakdown: ${statusLine}`,
    `Projects:`,
    projectLines || "  (none)",
  ]
    .filter(Boolean)
    .join("\n");
};

/**
 * Convert a [{role, content}] chat history into Gemini's `contents` format.
 * Gemini uses "user" and "model" roles.
 */
const toGeminiContents = (history: ChatTurn[], userMessage: string) => {
  const turns = history.map((t) => ({
    role: t.role === "assistant" ? "model" : "user",
    parts: [{ text: t.content }],
  }));
  turns.push({ role: "user", parts: [{ text: userMessage }] });
  return turns;
};

export const chatWithAIService = async ({
  message,
  history = [],
  workspaceId,
}: {
  message: string;
  history?: ChatTurn[];
  workspaceId?: string;
}): Promise<{ reply: string }> => {
  if (!isAIEnabled()) {
    throw new BadRequestException(
      "AI assistant is not configured. Set GEMINI_API_KEY in the backend .env file."
    );
  }
  if (!message?.trim()) {
    throw new BadRequestException("Message is required.");
  }

  const workspaceContext = await buildWorkspaceContext(workspaceId);
  const systemText = workspaceContext
    ? `${SYSTEM_PROMPT}\n\n${workspaceContext}`
    : SYSTEM_PROMPT;

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.GEMINI_MODEL
    )}:generateContent?key=${encodeURIComponent(config.GEMINI_API_KEY)}`;

  const body = {
    systemInstruction: { role: "system", parts: [{ text: systemText }] },
    contents: toGeminiContents(history, message),
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
    },
    safetySettings: [],
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    throw new InternalServerException(
      `Failed to reach Gemini API: ${err?.message ?? "network error"}`
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new InternalServerException(
      `Gemini API error (${res.status}): ${text || res.statusText}`
    );
  }

  const data: any = await res.json();
  const reply: string =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ??
    data?.candidates?.[0]?.output ??
    "";

  if (!reply) {
    throw new InternalServerException(
      "Gemini returned an empty response. Try rephrasing your question."
    );
  }

  return { reply };
};

export const aiStatusService = () => ({
  enabled: isAIEnabled(),
  model: config.GEMINI_MODEL,
});

/* -------------------------------------------------------------------------
 * AI Task Auto-Generator
 * Given a free-form project description, ask Gemini to return a structured
 * list of tasks the user can review + bulk-create.
 * ----------------------------------------------------------------------- */

export interface GeneratedTask {
  title: string;
  description?: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status:
    | "BACKLOG"
    | "TODO"
    | "IN_PROGRESS"
    | "IN_REVIEW"
    | "DONE";
  assigneeHint?: string | null; // free-form name suggestion (matched on FE)
  daysFromNow?: number | null; // optional: number of days to set as dueDate
}

const GENERATOR_SYSTEM_PROMPT = `You are TeamSync's AI task generator. Given a
project description (and optionally the workspace context), produce a
structured JSON array of 8–15 actionable tasks. Each task object MUST have:

- title: short imperative phrase, e.g. "Set up CI pipeline"
- description: 1–2 sentences with concrete acceptance criteria
- priority: one of "LOW" | "MEDIUM" | "HIGH"
- status: always "TODO" unless the description clearly says otherwise
- assigneeHint: a member name from the provided list, or null
- daysFromNow: integer (1..60) representing how many days from today the task
  should be due, or null if no due date makes sense

Return ONLY a JSON array. Do not wrap it in markdown fences. Do not add prose.
Do not invent member names that are not in the list.`;

const fenceStrip = (raw: string): string =>
  raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

const safeParseTaskArray = (raw: string): GeneratedTask[] => {
  const cleaned = fenceStrip(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Last-resort: try to extract the first JSON array substring.
    const first = cleaned.indexOf("[");
    const last = cleaned.lastIndexOf("]");
    if (first === -1 || last === -1) {
      throw new InternalServerException(
        "AI returned a non-JSON response. Try again or refine the description."
      );
    }
    parsed = JSON.parse(cleaned.slice(first, last + 1));
  }
  if (!Array.isArray(parsed)) {
    throw new InternalServerException("AI did not return an array of tasks.");
  }
  const validPriorities = Object.values(TaskPriorityEnum);
  const validStatuses = Object.values(TaskStatusEnum);
  return parsed
    .filter((x) => x && typeof x === "object" && typeof (x as any).title === "string")
    .map((x: any) => ({
      title: String(x.title).slice(0, 200).trim(),
      description: x.description ? String(x.description).slice(0, 1500) : undefined,
      priority: validPriorities.includes(x.priority)
        ? x.priority
        : "MEDIUM",
      status: validStatuses.includes(x.status) ? x.status : "TODO",
      assigneeHint:
        typeof x.assigneeHint === "string" && x.assigneeHint.trim()
          ? x.assigneeHint.trim()
          : null,
      daysFromNow:
        typeof x.daysFromNow === "number" &&
        x.daysFromNow >= 1 &&
        x.daysFromNow <= 365
          ? Math.floor(x.daysFromNow)
          : null,
    }));
};

export const generateTasksWithAIService = async ({
  workspaceId,
  description,
}: {
  workspaceId: string;
  description: string;
}): Promise<{ tasks: GeneratedTask[]; members: { _id: string; name: string }[] }> => {
  if (!isAIEnabled()) {
    throw new BadRequestException(
      "AI assistant is not configured. Set GEMINI_API_KEY in the backend .env file."
    );
  }
  if (!description?.trim()) {
    throw new BadRequestException("Description is required.");
  }

  const workspace = await WorkspaceModel.findById(workspaceId).lean();
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  const members = await MemberModel.find({ workspaceId })
    .populate("userId", "_id name")
    .lean();
  const memberList = members
    .map((m: any) => ({
      _id: String(m.userId?._id),
      name: m.userId?.name ?? "Member",
    }))
    .filter((m) => m._id);

  const memberLines = memberList
    .map((m) => `- ${m.name}`)
    .join("\n");

  const userPrompt = [
    `Workspace: ${workspace.name}`,
    workspace.description ? `Description: ${workspace.description}` : "",
    `Members available to assign:\n${memberLines || "(none)"}`,
    `\nProject description to break down into tasks:\n${description}`,
  ]
    .filter(Boolean)
    .join("\n");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(config.GEMINI_API_KEY)}`;

  const body = {
    systemInstruction: {
      role: "system",
      parts: [{ text: GENERATOR_SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
    },
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err: any) {
    throw new InternalServerException(
      `Failed to reach Gemini API: ${err?.message ?? "network error"}`
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new InternalServerException(
      `Gemini API error (${res.status}): ${text || res.statusText}`
    );
  }

  const data: any = await res.json();
  const raw: string =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";

  if (!raw) {
    throw new InternalServerException(
      "Gemini returned an empty response for task generation."
    );
  }

  const tasks = safeParseTaskArray(raw);
  return { tasks, members: memberList };
};
