import { body } from "express-validator";

export const createChatValidator = [body("userId").isMongoId().withMessage("Invalid user.")];
