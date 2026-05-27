import mongoose from "mongoose";
import ActivityModel, {
  ActivityDocument,
  ActivitySubject,
  ActivityVerb,
} from "../models/activity.model";
import UserModel from "../models/user.model";
import {
  ActivityPayload,
  EVT,
  EventName,
  workspaceRoom,
  taskRoom,
} from "./events";
import { getIO } from "./socket.server";

const safeIO = () => {
  try {
    return getIO();
  } catch {
    // Socket.IO is not initialized (e.g. running a seeder script). Skip
    // emission silently so the calling service still completes.
    return null;
  }
};

/**
 * Emit a Socket.IO event to a workspace room. No-op if IO is not running.
 */
export const emitToWorkspace = (
  workspaceId: string,
  event: EventName,
  payload: any
) => {
  const io = safeIO();
  if (!io) return;
  io.to(workspaceRoom(workspaceId)).emit(event, payload);
};

export const emitToTask = (
  taskId: string,
  event: EventName,
  payload: any
) => {
  const io = safeIO();
  if (!io) return;
  io.to(taskRoom(taskId)).emit(event, payload);
};

/**
 * Persist + broadcast an activity event. The same emitter call drives both
 * the workspace activity feed (via the DB) and the live realtime stream.
 */
export const recordActivity = async (params: {
  workspaceId: string | mongoose.Types.ObjectId;
  actorId: string | mongoose.Types.ObjectId;
  verb: ActivityVerb;
  subjectType: ActivitySubject;
  subjectId: string | mongoose.Types.ObjectId;
  snapshot?: Record<string, any>;
  // Optional: emit a domain event in addition to the activity event.
  alsoEmit?: { event: EventName; payload: any };
  alsoEmitToTask?: { taskId: string; event: EventName; payload: any };
}): Promise<void> => {
  const {
    workspaceId,
    actorId,
    verb,
    subjectType,
    subjectId,
    snapshot = {},
    alsoEmit,
    alsoEmitToTask,
  } = params;

  let activity: ActivityDocument | null = null;
  try {
    activity = await ActivityModel.create({
      workspace: workspaceId,
      actor: actorId,
      verb,
      subjectType,
      subjectId,
      snapshot,
    });
  } catch (err) {
    // Activity logging must never break a write. Log and move on.
    // eslint-disable-next-line no-console
    console.warn("[activity] failed to persist:", err);
  }

  // Hydrate the actor for the realtime payload (cheap; userId already loaded
  // in service layer most of the time, but we don't have its name here).
  let actor = { _id: String(actorId), name: "Member", profilePicture: null as string | null };
  try {
    const user = await UserModel.findById(actorId).select("name profilePicture").lean();
    if (user) {
      actor = {
        _id: String(user._id),
        name: user.name ?? "Member",
        profilePicture: (user.profilePicture as string | null) ?? null,
      };
    }
  } catch {
    // ignore
  }

  if (activity) {
    const payload: ActivityPayload = {
      _id: String(activity._id),
      workspace: String(workspaceId),
      actor,
      verb,
      subjectType,
      subjectId: String(subjectId),
      snapshot,
      createdAt: activity.createdAt.toISOString(),
    };
    emitToWorkspace(String(workspaceId), EVT.Activity, payload);
  }

  if (alsoEmit) {
    emitToWorkspace(String(workspaceId), alsoEmit.event, alsoEmit.payload);
  }
  if (alsoEmitToTask) {
    emitToTask(alsoEmitToTask.taskId, alsoEmitToTask.event, alsoEmitToTask.payload);
  }
};
