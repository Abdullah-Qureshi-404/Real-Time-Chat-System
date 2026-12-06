import http from "http";
import { env } from "./config/env";
import app from "./app";
import connectDB from "./config/db";
import { initSocket } from "./socket";

const server = http.createServer(app);
initSocket(server);

connectDB().then(() => {
  server.listen(env.port, () => console.log(`Server running on port ${env.port}`));
});
