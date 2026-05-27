import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragStartEvent,
} from "@dnd-kit/core";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, User2 } from "lucide-react";

import {
  getProjectBoardQueryFn,
  moveTaskMutationFn,
} from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const STATUS_COLUMNS = [
  { key: "BACKLOG", label: "Backlog", color: "bg-slate-100 text-slate-700" },
  { key: "TODO", label: "To Do", color: "bg-blue-100 text-blue-700" },
  { key: "IN_PROGRESS", label: "In Progress", color: "bg-amber-100 text-amber-700" },
  { key: "IN_REVIEW", label: "In Review", color: "bg-purple-100 text-purple-700" },
  { key: "DONE", label: "Done", color: "bg-green-100 text-green-700" },
] as const;

const PRIORITY_COLOR: Record<string, string> = {
  LOW: "bg-gray-200 text-gray-700",
  MEDIUM: "bg-amber-200 text-amber-800",
  HIGH: "bg-red-200 text-red-800",
};

type Task = {
  _id: string;
  taskCode: string;
  title: string;
  status: string;
  priority: string;
  assignedTo?: { _id: string; name: string; profilePicture?: string | null } | null;
  dueDate?: string | null;
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

const TaskCard = ({ task, dragging }: { task: Task; dragging?: boolean }) => {
  return (
    <div
      className={cn(
        "rounded-md border bg-background p-3 shadow-sm transition-colors hover:border-primary/50",
        dragging && "opacity-60 ring-2 ring-primary/40"
      )}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="mt-0.5 h-4 w-4 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <div className="text-[11px] uppercase text-muted-foreground">
            {task.taskCode}
          </div>
          <div className="text-sm font-medium leading-snug line-clamp-3">
            {task.title}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <Badge
              className={cn(
                "px-1.5 py-0 text-[10px] font-semibold",
                PRIORITY_COLOR[task.priority] ?? PRIORITY_COLOR.MEDIUM
              )}
            >
              {task.priority}
            </Badge>
            {task.assignedTo ? (
              <Avatar className="h-6 w-6">
                {task.assignedTo.profilePicture && (
                  <AvatarImage src={task.assignedTo.profilePicture} />
                )}
                <AvatarFallback className="text-[10px]">
                  {initials(task.assignedTo.name)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <User2 className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DraggableCard = ({ task }: { task: Task }) => {
  const { setNodeRef, transform, listeners, attributes, isDragging } =
    useDraggable({ id: task._id });
  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  } as React.CSSProperties;
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <TaskCard task={task} />
    </div>
  );
};

const DroppableColumn = ({
  status,
  label,
  color,
  tasks,
}: {
  status: string;
  label: string;
  color: string;
  tasks: Task[];
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-72 flex-shrink-0 flex-col rounded-lg border bg-muted/30 transition-colors",
        isOver && "border-primary bg-muted/60"
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex items-center gap-2">
          <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-semibold", color)}>
            {label}
          </span>
          <span className="text-[11px] text-muted-foreground">{tasks.length}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 overflow-y-auto p-2">
        {tasks.length === 0 && (
          <div className="rounded border border-dashed border-muted py-6 text-center text-xs text-muted-foreground">
            Drop here
          </div>
        )}
        {tasks.map((t) => (
          <DraggableCard key={t._id} task={t} />
        ))}
      </div>
    </div>
  );
};

const Board = ({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["board", workspaceId, projectId],
    queryFn: () => getProjectBoardQueryFn({ workspaceId, projectId }),
    enabled: !!workspaceId && !!projectId,
  });

  // Local optimistic copy of the columns so drag is instant.
  const [columns, setColumns] = useState<Record<string, Task[]>>({});
  useEffect(() => {
    if (data?.columns) setColumns(data.columns as Record<string, Task[]>);
  }, [data]);

  const moveMutation = useMutation({
    mutationFn: moveTaskMutationFn,
    onError: (err: any) => {
      toast({
        title: "Failed to move task",
        description: err?.response?.data?.message ?? err?.message,
        variant: "destructive",
      });
      // Roll back by re-fetching the source of truth.
      qc.invalidateQueries({ queryKey: ["board", workspaceId, projectId] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor)
  );

  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const findTask = (id: string): { col: string; task: Task } | null => {
    for (const [col, list] of Object.entries(columns)) {
      const found = list.find((t) => t._id === id);
      if (found) return { col, task: found };
    }
    return null;
  };

  const handleDragStart = (e: DragStartEvent) => {
    const found = findTask(String(e.active.id));
    if (found) setActiveTask(found.task);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveTask(null);
    if (!e.over) return;
    const taskId = String(e.active.id);
    const toStatus = String(e.over.id);
    const found = findTask(taskId);
    if (!found || found.col === toStatus) return;

    // Optimistic update
    setColumns((prev) => {
      const next = { ...prev };
      next[found.col] = next[found.col].filter((t) => t._id !== taskId);
      const moved: Task = { ...found.task, status: toStatus };
      next[toStatus] = [...(next[toStatus] ?? []), moved];
      return next;
    });

    moveMutation.mutate({
      workspaceId,
      taskId,
      status: toStatus,
      position: Date.now(),
    });
  };

  const orderedColumns = useMemo(
    () =>
      STATUS_COLUMNS.map((c) => ({
        ...c,
        tasks: (columns[c.key] ?? []) as Task[],
      })),
    [columns]
  );

  if (isLoading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading board…
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex w-full gap-4 overflow-x-auto pb-4">
        {orderedColumns.map((c) => (
          <DroppableColumn
            key={c.key}
            status={c.key}
            label={c.label}
            color={c.color}
            tasks={c.tasks}
          />
        ))}
      </div>
      <DragOverlay>{activeTask ? <TaskCard task={activeTask} dragging /> : null}</DragOverlay>
    </DndContext>
  );
};

export default Board;
