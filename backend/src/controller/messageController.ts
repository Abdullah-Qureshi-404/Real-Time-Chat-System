import { Request, Response } from "express";
import Message from "../models/messageModel";
import { getUserId } from "../middlewares/authMiddleware";
import { findChatForUser } from "../services/chatService";
import { emitToUsers } from "../socket";

const PAGE_SIZE = 50;

export const sendMessage = async (req: Request, res: Response) => {
  const senderId = getUserId(req);
  const { chatId, content, clientId } = req.body;

  const chat = await findChatForUser(chatId, senderId);
  if (!chat) return res.status(404).json({ message: "Chat not found." });

  // A retry with the same clientId returns the first message instead of saving a duplicate.
  let message = clientId ? await Message.findOne({ senderId, clientId }) : null;
  if (!message) {
    message = await Message.create({ chatId, senderId, content, clientId });
    chat.lastMessage = message._id as typeof chat.lastMessage;
    await chat.save();
  }
  await message.populate("senderId", "name");

  emitToUsers(chat.participants.map(String), "messageReceived", message);
  res.json({ success: true, data: message });
};

// Newest page first; pass ?before=<messageId> to load older messages.
export const getMessageByChatId = async (req: Request, res: Response) => {
  const chatId = String(req.params.chatId);
  if (!(await findChatForUser(chatId, getUserId(req)))) {
    return res.status(404).json({ message: "Chat not found." });
  }

  const before = req.query.before;
  const messages = await Message.find(before ? { chatId, _id: { $lt: before } } : { chatId })
    .sort({ _id: -1 })
    .limit(PAGE_SIZE)
    .populate("senderId", "name");

  res.json({ messages: messages.reverse(), hasMore: messages.length === PAGE_SIZE });
};
