import express from "express";
import { requireAuth, adminOnly } from "../middleware/auth";
import * as rateController from "../controllers/rate.controller";

const router = express.Router();

router.get("/", requireAuth, rateController.getAll);
router.post("/", requireAuth, adminOnly, rateController.create);
router.put("/:id", requireAuth, adminOnly, rateController.update);
router.delete("/:id", requireAuth, adminOnly, rateController.remove);

export default router;
