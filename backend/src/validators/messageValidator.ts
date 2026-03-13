import { body } from "express-validator";

export const sendMessageValidator = [
  body("chatId")
    .notEmpty()
    .withMessage("Chat ID is required")
    .isMongoId()
    .withMessage("Invalid chat ID format"),

  body("content")
    .notEmpty()
    .withMessage("Message content is required")
    .isLength({ min: 1 })
    .withMessage("Message cannot be empty"),
];

