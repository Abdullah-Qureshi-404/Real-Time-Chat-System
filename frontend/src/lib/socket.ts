import { io, type Socket } from "socket.io-client";
import { API_BASE } from "./api";

let socket: Socket | null = null;

export const connectSocket = (token: string) => {
  socket ??= io(API_BASE, { auth: { token } });
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
