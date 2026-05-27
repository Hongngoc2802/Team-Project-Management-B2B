import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import {
  aiStatusService,
  chatWithAIService,
  generateTasksWithAIService,
} from "../services/ai.service";
import {
  aiChatSchema,
  aiGenerateTasksSchema,
} from "../validation/ai.validation";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import { Permissions } from "../enums/role.enum";

export const aiStatusController = asyncHandler(
  async (_req: Request, res: Response) => {
    return res.status(HTTPSTATUS.OK).json(aiStatusService());
  }
);

export const aiChatController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = aiChatSchema.parse(req.body);
    const { reply } = await chatWithAIService(body);
    return res.status(HTTPSTATUS.OK).json({ reply });
  }
);

export const aiGenerateTasksController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const body = aiGenerateTasksSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, body.workspaceId);
    roleGuard(role, [Permissions.CREATE_TASK]);

    const { tasks, members } = await generateTasksWithAIService(body);
    return res.status(HTTPSTATUS.OK).json({ tasks, members });
  }
);
