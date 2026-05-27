import type { Server as HTTPServer } from "http";
import { Server as IOServer, Socket } from "socket.io";
import session from "cookie-session";
import passport from "passport";

import { config } from "../config/app.config";
import MemberModel from "../models/member.model";
import {
  EVT,
  PresencePayload,
  PresenceStatePayload,
  workspaceRoom,
  taskRoom,
} from "./events";

type SocketWithUser = Socket & {
  data: {
    user?: {
      _id: string;
      name: string;
      profilePicture?: string | null;
    };
  };
};

let ioInstance: IOServer | null = null;

export const getIO = (): IOServer => {
  if (!ioInstance) {
    throw new Error("Socket.IO not initialized. Call attachSocketIO first.");
  }
  return ioInstance;
};

/** Adapt an Express middleware to Socket.IO's middleware signature. */
const wrap =
  (mw: any) => (socket: Socket, next: (err?: any) => void) =>
    mw(socket.request, {}, next as any);

/**
 * Track who is in which room so a newly-connecting socket can ask for the
 * current presence state and we can broadcast leaves on disconnect.
 *
 * roomMembership: room -> Map<userId, {sockets:Set<socketId>, name, avatar}>
 */
const roomMembership = new Map<
  string,
  Map<string, { sockets: Set<string>; name: string; profilePicture?: string | null }>
>();

const presenceUsersInRoom = (room: string): PresenceStatePayload["users"] => {
  const userMap = roomMembership.get(room);
  if (!userMap) return [];
  return Array.from(userMap.entries()).map(([userId, info]) => ({
    userId,
    name: info.name,
    profilePicture: info.profilePicture,
  }));
};

const trackJoin = (
  socket: SocketWithUser,
  room: string
): { firstSocketForUser: boolean } => {
  const user = socket.data.user!;
  let userMap = roomMembership.get(room);
  if (!userMap) {
    userMap = new Map();
    roomMembership.set(room, userMap);
  }
  let entry = userMap.get(user._id);
  if (!entry) {
    entry = {
      sockets: new Set(),
      name: user.name,
      profilePicture: user.profilePicture,
    };
    userMap.set(user._id, entry);
  }
  const firstSocketForUser = entry.sockets.size === 0;
  entry.sockets.add(socket.id);
  return { firstSocketForUser };
};

const trackLeave = (
  socket: SocketWithUser,
  room: string
): { lastSocketForUser: boolean } => {
  const user = socket.data.user!;
  const userMap = roomMembership.get(room);
  if (!userMap) return { lastSocketForUser: false };
  const entry = userMap.get(user._id);
  if (!entry) return { lastSocketForUser: false };
  entry.sockets.delete(socket.id);
  if (entry.sockets.size === 0) {
    userMap.delete(user._id);
    if (userMap.size === 0) roomMembership.delete(room);
    return { lastSocketForUser: true };
  }
  return { lastSocketForUser: false };
};

export const attachSocketIO = (server: HTTPServer): IOServer => {
  const io = new IOServer(server, {
    cors: {
      origin: config.FRONTEND_ORIGIN,
      credentials: true,
    },
  });

  // Reuse the same Express auth middlewares so the cookie-session user is
  // available on the socket handshake.
  const sessionMiddleware = session({
    name: "session",
    keys: [config.SESSION_SECRET],
    maxAge: 24 * 60 * 60 * 1000,
    secure: config.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  });
  io.use(wrap(sessionMiddleware));
  io.use(wrap(passport.initialize()));
  io.use(wrap(passport.session()));

  io.use((socket: SocketWithUser, next) => {
    const req = socket.request as any;
    const u = req.user;
    if (!u || !u._id) {
      return next(new Error("Unauthorized"));
    }
    socket.data.user = {
      _id: String(u._id),
      name: u.name ?? "Member",
      profilePicture: u.profilePicture ?? null,
    };
    next();
  });

  io.on("connection", (socket: SocketWithUser) => {
    // -- workspace room ----------------------------------------------------
    socket.on("workspace:join", async (workspaceId: string) => {
      if (!workspaceId) return;
      const isMember = await MemberModel.exists({
        userId: socket.data.user!._id,
        workspaceId,
      });
      if (!isMember) return; // silently ignore — RBAC isolation

      const room = workspaceRoom(workspaceId);
      socket.join(room);
      const { firstSocketForUser } = trackJoin(socket, room);

      // Send the current presence state to the new joiner.
      const state: PresenceStatePayload = {
        room,
        users: presenceUsersInRoom(room),
      };
      socket.emit(EVT.PresenceState, state);

      if (firstSocketForUser) {
        const payload: PresencePayload = {
          room,
          userId: socket.data.user!._id,
          name: socket.data.user!.name,
          profilePicture: socket.data.user!.profilePicture,
        };
        socket.to(room).emit(EVT.PresenceJoin, payload);
      }
    });

    socket.on("workspace:leave", (workspaceId: string) => {
      if (!workspaceId) return;
      const room = workspaceRoom(workspaceId);
      const { lastSocketForUser } = trackLeave(socket, room);
      socket.leave(room);
      if (lastSocketForUser) {
        const payload: PresencePayload = {
          room,
          userId: socket.data.user!._id,
          name: socket.data.user!.name,
          profilePicture: socket.data.user!.profilePicture,
        };
        socket.to(room).emit(EVT.PresenceLeave, payload);
      }
    });

    // -- task room (granular presence on a specific task) ------------------
    socket.on("task:join", (taskId: string) => {
      if (!taskId) return;
      const room = taskRoom(taskId);
      socket.join(room);
      const { firstSocketForUser } = trackJoin(socket, room);
      const state: PresenceStatePayload = {
        room,
        users: presenceUsersInRoom(room),
      };
      socket.emit(EVT.PresenceState, state);
      if (firstSocketForUser) {
        const payload: PresencePayload = {
          room,
          userId: socket.data.user!._id,
          name: socket.data.user!.name,
          profilePicture: socket.data.user!.profilePicture,
        };
        socket.to(room).emit(EVT.PresenceJoin, payload);
      }
    });

    socket.on("task:leave", (taskId: string) => {
      if (!taskId) return;
      const room = taskRoom(taskId);
      const { lastSocketForUser } = trackLeave(socket, room);
      socket.leave(room);
      if (lastSocketForUser) {
        const payload: PresencePayload = {
          room,
          userId: socket.data.user!._id,
          name: socket.data.user!.name,
          profilePicture: socket.data.user!.profilePicture,
        };
        socket.to(room).emit(EVT.PresenceLeave, payload);
      }
    });

    socket.on("disconnect", () => {
      // Iterate over every room the socket belonged to and emit a leave if
      // this was the user's last connection in that room.
      for (const room of socket.rooms) {
        if (room === socket.id) continue;
        const { lastSocketForUser } = trackLeave(socket, room);
        if (lastSocketForUser) {
          const payload: PresencePayload = {
            room,
            userId: socket.data.user!._id,
            name: socket.data.user!.name,
            profilePicture: socket.data.user!.profilePicture,
          };
          socket.to(room).emit(EVT.PresenceLeave, payload);
        }
      }
    });
  });

  ioInstance = io;
  return io;
};
