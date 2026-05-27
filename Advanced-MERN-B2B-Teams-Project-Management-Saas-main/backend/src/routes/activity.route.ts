import { Router } from "express";
import { listWorkspaceActivityController } from "../controllers/activity.controller";

const activityRoutes = Router();

activityRoutes.get(
  "/workspace/:workspaceId",
  listWorkspaceActivityController
);

export default activityRoutes;
