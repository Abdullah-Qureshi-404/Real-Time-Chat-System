import { body } from "express-validator";

const email = body("email").trim().isEmail().withMessage("Enter a valid email address.").toLowerCase();

export const signupValidator = [
  body("name", "Name must be 3 to 50 characters.").isString().trim().isLength({ min: 3, max: 50 }),
  email,
  body("password", "Password must be at least 8 characters.").isString().isLength({ min: 8, max: 128 }),
];

export const loginValidator = [
  email,
  body("password", "Enter your password.").isString().notEmpty(),
];
