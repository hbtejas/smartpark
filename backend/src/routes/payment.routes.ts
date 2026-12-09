import express from "express";
import { requireAuth, adminOnly } from "../middleware/auth";
import * as paymentController from "../controllers/payment.controller";

const router = express.Router();

router.get("/", requireAuth, paymentController.getAll);
router.get("/export/csv", requireAuth, adminOnly, paymentController.downloadCsv);
router.get("/:id", requireAuth, paymentController.getById);
router.post("/", requireAuth, adminOnly, paymentController.create);
router.put("/:id/status", requireAuth, adminOnly, paymentController.updateStatus);

export default router;
