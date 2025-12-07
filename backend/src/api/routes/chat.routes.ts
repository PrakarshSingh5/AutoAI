import { Router } from "express";
import * as chatController from "../controllers/chat.controller";

const router = Router();

// Specific routes MUST come before parameterized routes
// router.post("/", chatController.sendMessage);
router.get("/", chatController.getConversations);
router.post("/new", chatController.createConversation);
router.get("/stream", chatController.getStreamData); // MUST be before /:conversationId
router.get("/:conversationId", chatController.getConversation);
router.delete("/:conversationId", chatController.deleteConversation);

export default router;
