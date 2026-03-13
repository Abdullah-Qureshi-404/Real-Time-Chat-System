import { Router } from "express";
import { getUsers, login, signup } from "../controller/authController";
import { signupValidator ,loginValidator } from "../validators/authValidator";
import { validateRequest } from "../middlewares/validateRequest";
import { protect } from "../middlewares/authMiddleware";

const router = Router();

router.post("/signup", signupValidator, validateRequest, signup);
router.post("/login", loginValidator, validateRequest, login);
router.get("/users", protect, getUsers);



export default router;
