import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "./config/env";
import { verifyToken } from "./middlewares/authMiddleware";

let io: Server | null = null;

export const initSocket = (server: HttpServer) => {
  io = new Server(server, { cors: { origin: env.clientOrigin, credentials: true } });

  // The user's identity comes only from their verified login token.
  io.use((socket, next) => {
    try {
      socket.data.userId = verifyToken(socket.handshake.auth?.token).id;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  // One room per user, so every tab and device of that user gets their messages.
  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });
  return io;
};

export const emitToUsers = (userIds: string[], event: string, payload: unknown) => {
  io?.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
};
