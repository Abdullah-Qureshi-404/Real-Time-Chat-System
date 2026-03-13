import { Router } from "express";
import {
  sendMessage,
  getMessageByChatId,
} from "../controller/messageController";
import { protect } from "../middlewares/authMiddleware";
import { sendMessageValidator } from "../validators/messageValidator";
import { validateRequest } from "../middlewares/validateRequest";
const router = Router();

//for Sending message to a chat (message in chat)
router.post("/", protect, sendMessageValidator, validateRequest, sendMessage);

// for getting all messages of a chat
router.get("/:chatId", protect, getMessageByChatId);

export default router;
