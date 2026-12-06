import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

interface AuthUser {
  id: string;
  email: string;
}

type AuthRequest = Request & { user?: AuthUser };

export const signToken = (user: { _id: unknown; email: string }) =>
  jwt.sign({ id: String(user._id), email: user.email }, env.jwtSecret, { expiresIn: "1d" });

export const verifyToken = (token: unknown) => jwt.verify(String(token ?? ""), env.jwtSecret) as AuthUser;

export const protect = (req: AuthRequest, res: Response, next: NextFunction) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Please log in to continue." });
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ message: "Your session expired. Please log in again." });
  }
};

// Only call on routes behind `protect`.
export const getUserId = (req: Request) => (req as AuthRequest).user!.id;
