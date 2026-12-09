import express from "express";
import { requireAuth, adminOnly } from "../middleware/auth";
import * as settingsController from "../controllers/settings.controller";

const router = express.Router();

router.get("/", requireAuth, settingsController.get);
router.put("/", requireAuth, adminOnly, settingsController.update);

export default router;
