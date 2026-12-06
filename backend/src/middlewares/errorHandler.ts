import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";

export const notFound = (_req: Request, res: Response) => {
  res.status(404).json({ message: "Not found" });
};

// Express 5 forwards errors from async handlers here, so controllers need no try/catch.
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status = (err as { status?: number }).status;
  if (err instanceof mongoose.Error.CastError || err instanceof mongoose.Error.ValidationError || (status && status < 500)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
};
