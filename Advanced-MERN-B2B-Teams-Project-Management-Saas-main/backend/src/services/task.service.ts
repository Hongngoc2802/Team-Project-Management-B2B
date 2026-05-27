import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import { BadRequestException, NotFoundException } from "../utils/appError";
import { recordActivity } from "../realtime/emitter";
import { EVT } from "../realtime/events";

const taskSnapshot = (task: any) => ({
  taskCode: task.taskCode,
  title: task.title,
  status: task.status,
  priority: task.priority,
  project: String(task.project),
  assignedTo: task.assignedTo ? String(task.assignedTo) : null,
});

export const createTaskService = async (
  workspaceId: string,
  projectId: string,
  userId: string,
  body: {
    title: string;
    description?: string;
    priority: string;
    status: string;
    assignedTo?: string | null;
    dueDate?: string;
  }
) => {
  const { title, description, priority, status, assignedTo, dueDate } = body;

  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }
  if (assignedTo) {
    const isAssignedUserMember = await MemberModel.exists({
      userId: assignedTo,
      workspaceId,
    });

    if (!isAssignedUserMember) {
      throw new Error("Assigned user is not a member of this workspace.");
    }
  }
  const task = new TaskModel({
    title,
    description,
    priority: priority || TaskPriorityEnum.MEDIUM,
    status: status || TaskStatusEnum.TODO,
    assignedTo,
    createdBy: userId,
    workspace: workspaceId,
    project: projectId,
    dueDate,
  });

  await task.save();

  await recordActivity({
    workspaceId,
    actorId: userId,
    verb: "task.created",
    subjectType: "task",
    subjectId: task._id as any,
    snapshot: taskSnapshot(task),
    alsoEmit: { event: EVT.TaskCreated, payload: { task } },
  });

  return { task };
};

export const updateTaskService = async (
  workspaceId: string,
  projectId: string,
  taskId: string,
  userId: string,
  body: {
    title: string;
    description?: string;
    priority: string;
    status: string;
    assignedTo?: string | null;
    dueDate?: string;
  }
) => {
  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findById(taskId);

  if (!task || task.project.toString() !== projectId.toString()) {
    throw new NotFoundException(
      "Task not found or does not belong to this project"
    );
  }

  const updatedTask = await TaskModel.findByIdAndUpdate(
    taskId,
    {
      ...body,
    },
    { new: true }
  );

  if (!updatedTask) {
    throw new BadRequestException("Failed to update task");
  }

  await recordActivity({
    workspaceId,
    actorId: userId,
    verb: "task.updated",
    subjectType: "task",
    subjectId: updatedTask._id as any,
    snapshot: taskSnapshot(updatedTask),
    alsoEmit: { event: EVT.TaskUpdated, payload: { task: updatedTask } },
  });

  return { updatedTask };
};

export const moveTaskService = async (
  workspaceId: string,
  taskId: string,
  userId: string,
  body: { status: string; position?: number }
) => {
  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
  });
  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  const validStatuses = Object.values(TaskStatusEnum) as string[];
  if (!validStatuses.includes(body.status)) {
    throw new BadRequestException("Invalid status value");
  }

  const fromStatus = task.status;
  task.status = body.status as any;
  if (typeof body.position === "number") {
    task.position = body.position;
  } else if (fromStatus !== body.status) {
    // Moved to a new column without an explicit position — drop at the bottom.
    task.position = Date.now();
  }
  await task.save();

  await recordActivity({
    workspaceId,
    actorId: userId,
    verb: "task.moved",
    subjectType: "task",
    subjectId: task._id as any,
    snapshot: { ...taskSnapshot(task), fromStatus, toStatus: task.status },
    alsoEmit: {
      event: EVT.TaskMoved,
      payload: {
        taskId: String(task._id),
        projectId: String(task.project),
        fromStatus,
        toStatus: task.status,
        position: task.position,
      },
    },
  });

  return { task };
};

export const bulkCreateTasksService = async (
  workspaceId: string,
  projectId: string,
  userId: string,
  tasks: Array<{
    title: string;
    description?: string;
    priority?: string;
    status?: string;
    assignedTo?: string | null;
    dueDate?: string | null;
  }>
) => {
  const project = await ProjectModel.findById(projectId);
  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }
  if (!Array.isArray(tasks) || tasks.length === 0) {
    throw new BadRequestException("No tasks provided");
  }

  const docs = tasks.map((t, i) => ({
    title: t.title,
    description: t.description ?? null,
    priority: t.priority ?? TaskPriorityEnum.MEDIUM,
    status: t.status ?? TaskStatusEnum.TODO,
    assignedTo: t.assignedTo ?? null,
    dueDate: t.dueDate ? new Date(t.dueDate) : null,
    createdBy: userId,
    workspace: workspaceId,
    project: projectId,
    position: Date.now() + i,
  }));

  const created = await TaskModel.insertMany(docs);

  // Emit one activity event per created task so the activity feed reflects
  // the bulk action (kept simple — no batching).
  for (const task of created) {
    await recordActivity({
      workspaceId,
      actorId: userId,
      verb: "task.created",
      subjectType: "task",
      subjectId: task._id as any,
      snapshot: taskSnapshot(task),
      alsoEmit: { event: EVT.TaskCreated, payload: { task } },
    });
  }

  return { tasks: created };
};

export const getAllTasksService = async (
  workspaceId: string,
  filters: {
    projectId?: string;
    status?: string[];
    priority?: string[];
    assignedTo?: string[];
    keyword?: string;
    dueDate?: string;
  },
  pagination: {
    pageSize: number;
    pageNumber: number;
  }
) => {
  const query: Record<string, any> = {
    workspace: workspaceId,
  };

  if (filters.projectId) {
    query.project = filters.projectId;
  }

  if (filters.status && filters.status?.length > 0) {
    query.status = { $in: filters.status };
  }

  if (filters.priority && filters.priority?.length > 0) {
    query.priority = { $in: filters.priority };
  }

  if (filters.assignedTo && filters.assignedTo?.length > 0) {
    query.assignedTo = { $in: filters.assignedTo };
  }

  if (filters.keyword && filters.keyword !== undefined) {
    query.title = { $regex: filters.keyword, $options: "i" };
  }

  if (filters.dueDate) {
    query.dueDate = {
      $eq: new Date(filters.dueDate),
    };
  }

  //Pagination Setup
  const { pageSize, pageNumber } = pagination;
  const skip = (pageNumber - 1) * pageSize;

  const [tasks, totalCount] = await Promise.all([
    TaskModel.find(query)
      .skip(skip)
      .limit(pageSize)
      .sort({ createdAt: -1 })
      .populate("assignedTo", "_id name profilePicture -password")
      .populate("project", "_id emoji name"),
    TaskModel.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    tasks,
    pagination: {
      pageSize,
      pageNumber,
      totalCount,
      totalPages,
      skip,
    },
  };
};

/**
 * Fetch every task in a project, grouped by status, ordered by position
 * within each column. Used by the Kanban board view.
 */
export const getProjectBoardService = async (
  workspaceId: string,
  projectId: string
) => {
  const project = await ProjectModel.findById(projectId);
  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const tasks = await TaskModel.find({
    workspace: workspaceId,
    project: projectId,
  })
    .sort({ position: 1 })
    .populate("assignedTo", "_id name profilePicture -password");

  const columns: Record<string, any[]> = {};
  for (const status of Object.values(TaskStatusEnum)) {
    columns[status as string] = [];
  }
  for (const t of tasks) {
    const key = String(t.status);
    if (!columns[key]) columns[key] = [];
    columns[key].push(t);
  }

  return { columns };
};

export const getTaskByIdService = async (
  workspaceId: string,
  projectId: string,
  taskId: string
) => {
  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
  }).populate("assignedTo", "_id name profilePicture -password");

  if (!task) {
    throw new NotFoundException("Task not found.");
  }

  return task;
};

export const deleteTaskService = async (
  workspaceId: string,
  taskId: string,
  userId: string
) => {
  const task = await TaskModel.findOneAndDelete({
    _id: taskId,
    workspace: workspaceId,
  });

  if (!task) {
    throw new NotFoundException(
      "Task not found or does not belong to the specified workspace"
    );
  }

  await recordActivity({
    workspaceId,
    actorId: userId,
    verb: "task.deleted",
    subjectType: "task",
    subjectId: task._id as any,
    snapshot: taskSnapshot(task),
    alsoEmit: {
      event: EVT.TaskDeleted,
      payload: { taskId: String(task._id), projectId: String(task.project) },
    },
  });

  return;
};
