import express from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import * as slotController from "../controllers/slot.controller";

const router = express.Router();

router.get("/", requireAuth, slotController.getAll);
router.get("/layout", requireAuth, slotController.getLayout);
router.get("/:id", requireAuth, slotController.getById);
router.post("/", requireAuth, requireRole("ADMIN"), slotController.create);
router.put("/:id", requireAuth, requireRole("ADMIN"), slotController.update);
router.delete("/:id", requireAuth, requireRole("ADMIN"), slotController.remove);

export default router;
