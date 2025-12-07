import { Router } from "express";
import * as AuthController from "../controllers/auth.controller";

import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.post("/logout", AuthController.logout);
router.delete("/delete", authMiddleware, AuthController.deleteAccount);

export default router;
