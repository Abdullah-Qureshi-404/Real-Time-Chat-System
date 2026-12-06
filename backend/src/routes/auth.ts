import { Router } from "express";
import { getUsers, login, signup } from "../controller/authController";
import { loginValidator, signupValidator } from "../validators/authValidator";
import { validateRequest } from "../middlewares/validateRequest";
import { protect } from "../middlewares/authMiddleware";
import { authLimiter } from "../middlewares/rateLimits";

const router = Router();

router.post("/signup", authLimiter, signupValidator, validateRequest, signup);
router.post("/login", authLimiter, loginValidator, validateRequest, login);
router.get("/users", protect, getUsers);

export default router;
