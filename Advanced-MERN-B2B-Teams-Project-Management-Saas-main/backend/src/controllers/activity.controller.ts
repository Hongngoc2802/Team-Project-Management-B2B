import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import { workspaceIdSchema } from "../validation/workspace.validation";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import { Permissions } from "../enums/role.enum";
import ActivityModel from "../models/activity.model";

export const listWorkspaceActivityController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);

    const activities = await ActivityModel.find({ workspace: workspaceId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "_id name profilePicture")
      .lean();

    return res.status(HTTPSTATUS.OK).json({
      message: "Activity feed fetched",
      activities,
    });
  }
);
