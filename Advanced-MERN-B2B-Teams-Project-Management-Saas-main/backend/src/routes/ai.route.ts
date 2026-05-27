import { Router } from "express";
import {
  aiChatController,
  aiGenerateTasksController,
  aiStatusController,
} from "../controllers/ai.controller";

const aiRoutes = Router();

aiRoutes.get("/status", aiStatusController);
aiRoutes.post("/chat", aiChatController);
aiRoutes.post("/generate-tasks", aiGenerateTasksController);

export default aiRoutes;
