import { z } from "zod";

const chatTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(4000),
  workspaceId: z.string().trim().min(1).optional(),
  history: z.array(chatTurnSchema).max(20).optional(),
});

export type AIChatInput = z.infer<typeof aiChatSchema>;

export const aiGenerateTasksSchema = z.object({
  workspaceId: z.string().trim().min(1),
  description: z.string().trim().min(10).max(4000),
});
