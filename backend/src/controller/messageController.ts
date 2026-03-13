import { Response, Request } from "express";
import Message from "../models/messageModel";
import Chat from "../models/chatModel";
import { io } from "../server";
import redis from "../config/redis";
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { chatId, content } = req.body;
    const senderId = (req as any).user.id;

    const chat = await Chat.findById(chatId).select("participants");
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    const isParticipant = chat.participants
      .map((id) => String(id))
      .includes(String(senderId));

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not a participant of this chat",
      });
    }

    const message = await Message.create({
      chatId,
      senderId,
      content,
    });

    await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id });

    const populatedMessage = await Message.findById(message._id)
      .populate("senderId", "name")
      .exec();

    if (!populatedMessage) {
      return res.status(500).json({
        success: false,
        message: "Failed to load sent message",
      });
    }

    io.to(chatId).emit("messageReceived", populatedMessage);

    for (const userId of chat.participants) {
      const socketId = await redis.get(`user:${userId as string}`);
      if (socketId) {
        io.to(socketId).emit("notification", {
          chatId,
          message: populatedMessage,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Message sent successfully",
      data: populatedMessage,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to send message",
      err,
    });
  }
};

export const getMessageByChatId = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;

    const message = await Message.find({ chatId })
      .populate("senderId", "name")
      .sort({ createdAt: 1 });

    res.status(200).json(message);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch messages", error });
  }
};
