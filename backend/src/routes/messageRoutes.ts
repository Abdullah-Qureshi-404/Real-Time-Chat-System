import { Router } from "express";
import { getMessageByChatId, sendMessage } from "../controller/messageController";
import { protect } from "../middlewares/authMiddleware";
import { getMessagesValidator, sendMessageValidator } from "../validators/messageValidator";
import { validateRequest } from "../middlewares/validateRequest";
import { sendLimiter } from "../middlewares/rateLimits";

const router = Router();

router.post("/", protect, sendLimiter, sendMessageValidator, validateRequest, sendMessage);
router.get("/:chatId", protect, getMessagesValidator, validateRequest, getMessageByChatId);

export default router;
