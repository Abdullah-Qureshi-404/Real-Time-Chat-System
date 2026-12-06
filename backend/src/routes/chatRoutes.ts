import { Router } from "express";
import { createChat, getUserChats } from "../controller/chatController";
import { protect } from "../middlewares/authMiddleware";
import { createChatValidator } from "../validators/chatValidator";
import { validateRequest } from "../middlewares/validateRequest";

const router = Router();

router.post("/", protect, createChatValidator, validateRequest, createChat);
router.get("/", protect, getUserChats);

export default router;
