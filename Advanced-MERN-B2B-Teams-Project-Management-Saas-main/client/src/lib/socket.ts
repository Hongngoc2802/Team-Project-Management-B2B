import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

const baseURL = import.meta.env.VITE_API_BASE_URL as string | undefined;

const deriveSocketUrl = (): string => {
  if (!baseURL) return "/";
  // VITE_API_BASE_URL ends with /api — strip it to get the origin.
  return baseURL.replace(/\/api\/?$/, "");
};

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(deriveSocketUrl(), {
      withCredentials: true,
      autoConnect: true,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
};

export const closeSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const SOCKET_EVENTS = {
  TaskCreated: "task:created",
  TaskUpdated: "task:updated",
  TaskMoved: "task:moved",
  TaskDeleted: "task:deleted",
  ProjectCreated: "project:created",
  ProjectUpdated: "project:updated",
  ProjectDeleted: "project:deleted",
  Activity: "activity:event",
  PresenceJoin: "presence:join",
  PresenceLeave: "presence:leave",
  PresenceState: "presence:state",
} as const;

export type SocketEventName =
  (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
