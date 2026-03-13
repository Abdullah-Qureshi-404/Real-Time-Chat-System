import Chat from "../models/chatModel";
import User from "../models/userModel";

import { Request, Response } from "express";

export const createChat = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    const loggedInUserId = (req as any).user.id;

    let chat = await Chat.findOne({
      participants: { $all: [loggedInUserId, userId] },
    })
      .populate("participants", "name email")
      .populate({
        path: "lastMessage",
        populate: { path: "senderId", select: "name" },
      });

    if (!chat) {
      chat = new Chat({
        participants: [loggedInUserId, userId],
      });
      await chat.save();
      chat = await Chat.findById(chat._id)
        .populate("participants", "name email")
        .populate({
          path: "lastMessage",
          populate: { path: "senderId", select: "name" },
        });
    }

    return res.status(200).json({ success: true, chat });
  } catch (err) {
    console.error("Error creating chat:", err);
    res.status(500).json({
      success: false,
      message: "Error creating chat",
    });
  }
};

export const getUserChats = async (req: Request, res: Response) => {
  try {
    const loggedInUserId = (req as any).user.id;

    const chats = await Chat.find({ participants: loggedInUserId })
      .populate("participants", "name email")
      .populate({
        path: "lastMessage",
        populate: { path: "senderId", select: "name" },
      })
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      chats,
    });
  } catch (err) {
    console.error("Error fetching chats:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching chats",
    });
  }
};
