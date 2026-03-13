import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db";
import authRoutes from "./routes/auth";
import http from "http";
import { Server } from "socket.io";
import chatRoutes from "./routes/chatRoutes";
import messageRoutes from "./routes/messageRoutes";
import redis from "./config/redis";
dotenv.config();
connectDB();

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true, 
  })
);

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/message", messageRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log("connection have build", socket.id);

  socket.on("register", async (userId: string) => {
    console.log(`User ${userId}  registered with the socket ${socket.id}`);
    await redis.set(`user:${userId}`, socket.id);
  });

    socket.on("joinChat", (chatId: string) => {
    socket.join(chatId);
    console.log(`User ${socket.id} joined chat: ${chatId}`);
  });

  socket.on("disconnect", async () => {
    console.log("Socket disconnected:", socket.id);

    const keys = await redis.keys("*");
    for (const key of keys) {
      const value = await redis.get(key);
      if (socket.id === value) {
        await redis.del(key);
        console.log(`Removed user ${key} from Redis`);
        break;
      }
    }
  });
 
});

export { io, server };
const PORT = process.env.PORT;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

