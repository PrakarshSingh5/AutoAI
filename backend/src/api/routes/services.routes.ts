import { Router } from "express";
import * as ServicesController from "../controllers/services.controller";

const router = Router();

router.get("/available", ServicesController.getAvailableServices);
router.get("/connected", ServicesController.getConnectedServices);
router.post("/connect", ServicesController.connectService);
router.delete("/:serviceName", ServicesController.disconnectService);

export default router;
