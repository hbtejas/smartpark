import express from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import * as vehicleController from "../controllers/vehicle.controller";

const router = express.Router();

router.get("/", requireAuth, vehicleController.getAll);
router.get("/:id", requireAuth, vehicleController.getById);
router.post("/", requireAuth, requireRole("ADMIN"), vehicleController.create);
router.put("/:id", requireAuth, requireRole("ADMIN"), vehicleController.update);
router.delete("/:id", requireAuth, requireRole("ADMIN"), vehicleController.remove);
router.get("/:id/history", requireAuth, vehicleController.getHistory);

export default router;
