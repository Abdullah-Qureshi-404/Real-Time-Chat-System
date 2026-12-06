import { body, param, query } from "express-validator";

export const sendMessageValidator = [
  body("chatId").isMongoId().withMessage("Invalid chat."),
  body("content", "Messages must be 1 to 4000 characters.").isString().trim().isLength({ min: 1, max: 4000 }),
  body("clientId").optional().isString().isLength({ max: 64 }),
];

export const getMessagesValidator = [
  param("chatId").isMongoId().withMessage("Invalid chat."),
  query("before").optional().isMongoId().withMessage("Invalid cursor."),
];
