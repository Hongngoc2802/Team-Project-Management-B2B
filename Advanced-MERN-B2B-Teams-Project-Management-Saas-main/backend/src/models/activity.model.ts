import mongoose, { Document, Schema } from "mongoose";

export type ActivityVerb =
  | "task.created"
  | "task.updated"
  | "task.moved"
  | "task.deleted"
  | "project.created"
  | "project.updated"
  | "project.deleted"
  | "member.joined"
  | "member.role_changed"
  | "member.removed";

export type ActivitySubject = "task" | "project" | "member";

export interface ActivityDocument extends Document {
  workspace: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  verb: ActivityVerb;
  subjectType: ActivitySubject;
  subjectId: mongoose.Types.ObjectId;
  // Lightweight snapshot so the feed can render even after the original
  // entity is deleted (e.g. "Alice deleted task #task-0123").
  snapshot: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<ActivityDocument>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    verb: { type: String, required: true },
    subjectType: { type: String, required: true },
    subjectId: { type: Schema.Types.ObjectId, required: true },
    snapshot: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

// Recent-first queries per workspace.
activitySchema.index({ workspace: 1, createdAt: -1 });

const ActivityModel = mongoose.model<ActivityDocument>(
  "Activity",
  activitySchema
);

export default ActivityModel;
