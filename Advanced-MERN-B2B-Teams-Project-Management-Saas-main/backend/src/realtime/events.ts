/**
 * Typed Socket.IO event names + payload shapes shared between server and
 * client. Keep this file dependency-free so it could be copy/symlinked into
 * the client if needed.
 */

import type { ActivityVerb, ActivitySubject } from "../models/activity.model";

export const EVT = {
  TaskCreated: "task:created",
  TaskUpdated: "task:updated",
  TaskMoved: "task:moved",
  TaskDeleted: "task:deleted",
  ProjectCreated: "project:created",
  ProjectUpdated: "project:updated",
  ProjectDeleted: "project:deleted",
  MemberJoined: "member:joined",
  MemberRoleChanged: "member:role_changed",
  MemberRemoved: "member:removed",
  Activity: "activity:event",
  PresenceJoin: "presence:join",
  PresenceLeave: "presence:leave",
  PresenceState: "presence:state",
} as const;

export type EventName = (typeof EVT)[keyof typeof EVT];

export interface ActivityPayload {
  _id: string;
  workspace: string;
  actor: { _id: string; name: string; profilePicture?: string | null };
  verb: ActivityVerb;
  subjectType: ActivitySubject;
  subjectId: string;
  snapshot: Record<string, any>;
  createdAt: string;
}

export interface PresencePayload {
  room: string; // workspace:<id> or task:<id>
  userId: string;
  name: string;
  profilePicture?: string | null;
}

export interface PresenceStatePayload {
  room: string;
  users: Array<{
    userId: string;
    name: string;
    profilePicture?: string | null;
  }>;
}

export const workspaceRoom = (workspaceId: string) =>
  `workspace:${workspaceId}`;
export const taskRoom = (taskId: string) => `task:${taskId}`;
