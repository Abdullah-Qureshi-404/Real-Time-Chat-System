import { Request, Response } from "express";
import Chat from "../models/chatModel";
import User from "../models/userModel";
import { getUserId } from "../middlewares/authMiddleware";

const chatPopulate = [
  { path: "participants", select: "name email" },
  { path: "lastMessage", populate: { path: "senderId", select: "name" } },
];

export const createChat = async (req: Request, res: Response) => {
  const me = getUserId(req);
  const { userId } = req.body;
  if (userId === me) {
    return res.status(400).json({ message: "You can't start a chat with yourself." });
  }
  if (!(await User.exists({ _id: userId }))) {
    return res.status(404).json({ message: "User not found." });
  }

  const pairKey = [me, userId].sort().join(":");
  const findOrCreate = () =>
    Chat.findOneAndUpdate(
      // The $size branch also matches chats created before pairKey existed, and backfills it.
      { $or: [{ pairKey }, { participants: { $all: [me, userId], $size: 2 } }] },
      { $set: { pairKey }, $setOnInsert: { participants: [me, userId] } },
      { upsert: true, new: true }
    ).populate(chatPopulate);

  let chat;
  try {
    chat = await findOrCreate();
  } catch (err) {
    // Two simultaneous requests: the unique pairKey lets only one insert win, so read that one.
    if ((err as { code?: number }).code !== 11000) throw err;
    chat = await findOrCreate();
  }
  res.json({ success: true, chat });
};

export const getUserChats = async (req: Request, res: Response) => {
  const chats = await Chat.find({ participants: getUserId(req) })
    .populate(chatPopulate)
    .sort({ updatedAt: -1 });
  res.json({ success: true, chats });
};
