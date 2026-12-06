import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

export const sendLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  message: { message: "You're sending messages too fast. Please slow down." },
});
