import { Router } from "express";
import * as WorkflowController from "../controllers/workflows.controller";

const router = Router();

router.post("/", WorkflowController.createWorkflow);
router.post("/parse", WorkflowController.parseWorkflow);
router.get("/", WorkflowController.getWorkflows);
router.post("/:workflowId/execute", WorkflowController.executeWorkflow);
router.delete("/:workflowId", WorkflowController.deleteWorkflow);
router.post("/check-requirements", WorkflowController.checkRequirements);

export default router;
