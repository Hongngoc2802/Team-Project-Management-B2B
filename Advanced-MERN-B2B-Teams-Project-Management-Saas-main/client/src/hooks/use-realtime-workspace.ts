import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";

/**
 * Joins the given workspace's Socket.IO room and invalidates relevant React
 * Query caches when realtime events arrive. The board / list / dashboard
 * pages all become live without code changes inside them.
 */
const useRealtimeWorkspace = (workspaceId: string | undefined) => {
  const qc = useQueryClient();

  useEffect(() => {
    if (!workspaceId) return;
    const socket = getSocket();

    const join = () => socket.emit("workspace:join", workspaceId);
    if (socket.connected) join();
    socket.on("connect", join);

    const refreshTasks = () => {
      qc.invalidateQueries({ queryKey: ["all-tasks"] });
      qc.invalidateQueries({ queryKey: ["board"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    };
    const refreshProjects = () => {
      qc.invalidateQueries({ queryKey: ["all-projects"] });
      qc.invalidateQueries({ queryKey: ["singleProject"] });
    };
    const refreshActivity = () => {
      qc.invalidateQueries({ queryKey: ["activity", workspaceId] });
    };

    socket.on(SOCKET_EVENTS.TaskCreated, refreshTasks);
    socket.on(SOCKET_EVENTS.TaskUpdated, refreshTasks);
    socket.on(SOCKET_EVENTS.TaskMoved, refreshTasks);
    socket.on(SOCKET_EVENTS.TaskDeleted, refreshTasks);
    socket.on(SOCKET_EVENTS.ProjectCreated, refreshProjects);
    socket.on(SOCKET_EVENTS.ProjectUpdated, refreshProjects);
    socket.on(SOCKET_EVENTS.ProjectDeleted, refreshProjects);
    socket.on(SOCKET_EVENTS.Activity, refreshActivity);

    return () => {
      socket.emit("workspace:leave", workspaceId);
      socket.off("connect", join);
      socket.off(SOCKET_EVENTS.TaskCreated, refreshTasks);
      socket.off(SOCKET_EVENTS.TaskUpdated, refreshTasks);
      socket.off(SOCKET_EVENTS.TaskMoved, refreshTasks);
      socket.off(SOCKET_EVENTS.TaskDeleted, refreshTasks);
      socket.off(SOCKET_EVENTS.ProjectCreated, refreshProjects);
      socket.off(SOCKET_EVENTS.ProjectUpdated, refreshProjects);
      socket.off(SOCKET_EVENTS.ProjectDeleted, refreshProjects);
      socket.off(SOCKET_EVENTS.Activity, refreshActivity);
    };
  }, [workspaceId, qc]);
};

export default useRealtimeWorkspace;
