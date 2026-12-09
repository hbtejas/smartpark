import express from "express";
import { requireAuth } from "../middleware/auth";
import * as dashboardController from "../controllers/dashboard.controller";

const router = express.Router();

router.get("/stats", requireAuth, dashboardController.stats);
router.get("/revenue", requireAuth, dashboardController.revenueChart);
router.get("/vehicle-activity", requireAuth, dashboardController.vehicleActivity);
router.get("/occupancy", requireAuth, dashboardController.occupancyChart);
router.get("/activity-log", requireAuth, dashboardController.recentActivity);
router.get("/recent-entries", requireAuth, dashboardController.recentEntries);

export default router;
