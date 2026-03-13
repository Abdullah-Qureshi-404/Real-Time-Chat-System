import { Router } from "express";
import { createChat, getUserChats } from "../controller/chatController";
import { protect } from "../middlewares/authMiddleware"; 
import { createChatValidator } from "../validators/chatValidator";
import { validateRequest } from "../middlewares/validateRequest";
const router = Router();

// for creating a chat between two users
router.post("/", protect, createChatValidator, validateRequest, createChat);

// for getting all chats of the logged-in user(from whom we have talked)
router.get("/", protect, getUserChats);

export default router;
 