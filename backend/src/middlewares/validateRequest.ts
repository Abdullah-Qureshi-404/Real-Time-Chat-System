import { NextFunction, Request, Response } from "express";
import { validationResult } from "express-validator";

export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req).array();
  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors[0].msg, errors });
  }
  next();
};
