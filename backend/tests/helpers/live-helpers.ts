/**
 * =========================================================
 * HELPERS: live (real-time) connection for the backend tests
 *
 * PURPOSE:
 * Starts the backend with its live server (Socket.IO) and
 * connects to it the same way the website does.
 *
 * You do not need to change this file to write a new test.
 * =========================================================
 */

import http from "http";
import { AddressInfo } from "net";
import { Server } from "socket.io";
import { io, Socket } from "socket.io-client";
import { app, wait } from "./test-helpers";
import { initSocket } from "../../src/socket";

// One event the server sent, e.g. { name: "messageReceived", data: { content: "Hi" } }.
type LiveEvent = { name: string; data: any };

// What connectLive() gives back.
export type LiveConnection = {
  connected: boolean; // true when the server accepted us
  error: string;      // the reason when it refused us, e.g. "Unauthorized"
  events: LiveEvent[]; // every event the server sent us
};

let liveServer: Server;
let serverAddress = "";
let openSockets: Socket[] = [];


/** Starts the backend and its live server on a free port. */
export async function startLiveServer() {
  const httpServer = http.createServer(app);
  liveServer = initSocket(httpServer);

  await new Promise<void>((resolve) => httpServer.listen(0, resolve));

  const port = (httpServer.address() as AddressInfo).port;
  serverAddress = "http://localhost:" + port;
}


/** Stops the live server. */
export function stopLiveServer() {
  return new Promise((resolve) => liveServer.close(resolve));
}


/** Connects with a login token (or none, to test that it is refused). */
export function connectLive(token?: string): Promise<LiveConnection> {
  return new Promise((resolve) => {
    const socket = io(serverAddress, { auth: { token: token }, transports: ["websocket"], reconnection: false });
    openSockets.push(socket);

    const connection: LiveConnection = { connected: false, error: "", events: [] };

    // Save every event the server sends.
    socket.onAny((name, data) => {
      connection.events.push({ name: name, data: data });
    });

    // The server accepted us.
    socket.on("connect", () => {
      connection.connected = true;
      resolve(connection);
    });

    // The server refused us.
    socket.on("connect_error", (error) => {
      connection.error = error.message;
      resolve(connection);
    });
  });
}


/** Closes every live connection that was opened. */
export function disconnectAll() {
  for (const socket of openSockets) {
    socket.disconnect();
  }
  openSockets = [];
}


/**
 * Waits (up to 3 seconds) for a "messageReceived" event with this text.
 * Returns the message, or undefined if it never arrived.
 */
export async function waitForMessage(connection: LiveConnection, text: string) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const event = connection.events.find((e) => e.name === "messageReceived" && e.data.content === text);
    if (event) {
      return event.data;
    }
    await wait(50);
  }
  return undefined;
}
