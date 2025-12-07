import { Router } from "express";
import * as SheetsController from "../controllers/sheets.controller";

const router = Router();

router.get("/spreadsheets", SheetsController.getUserSpreadsheets);

export default router;
