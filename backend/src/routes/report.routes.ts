import express from "express";
import { requireAuth, adminOnly } from "../middleware/auth";
import * as reportController from "../controllers/report.controller";

const router = express.Router();

router.get("/daily", requireAuth, adminOnly, reportController.dailyVehicleReport);
router.get("/monthly", requireAuth, adminOnly, reportController.monthlyReport);
router.get("/revenue", requireAuth, adminOnly, reportController.revenueReport);
router.get("/occupancy", requireAuth, adminOnly, reportController.occupancyReport);
router.get("/vehicles", requireAuth, adminOnly, reportController.vehicleTypeReport);

export default router;
