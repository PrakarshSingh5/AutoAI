import { Router } from "express";
import servicesRoutes from "./services.routes";
import workflowRoutes from "./workflows.routes";
import oauthRoutes from "./oauth.routes";
import authRoutes from "./auth.routes";
import sheetsRoutes from "./sheets.routes";
import chatRoutes from "./chat.routes";
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();

router.use("/auth", authRoutes);
router.use("/oauth", oauthRoutes);
router.use(authMiddleware);
router.use("/services", servicesRoutes);
router.use("/workflows", workflowRoutes);
router.use("/sheets", sheetsRoutes);
router.use("/chat", chatRoutes);

export default router;
