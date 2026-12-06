import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User, { IUser } from "../models/userModel";
import { getUserId, signToken } from "../middlewares/authMiddleware";

const toAuthResponse = (user: IUser) => ({
  user: { id: user._id, name: user.name, email: user.email, role: user.role },
  token: signToken(user),
});

export const signup = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json(toAuthResponse(user));
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }
  res.json(toAuthResponse(user));
};

export const getUsers = async (req: Request, res: Response) => {
  const users = await User.find({ _id: { $ne: getUserId(req) } }).select("_id name").sort({ name: 1 });
  res.json({ success: true, users });
};
