import express from "express";
import { requireAuth } from "../middleware/auth";
import { entry, exit, preview } from "../controllers/session.controller";
import { getAll, getActive, getById } from "../controllers/sessionQuery.controller";

const router = express.Router();

router.post("/entry", requireAuth, entry);
router.post("/:id/exit", requireAuth, exit);
router.get("/", requireAuth, getAll);
router.get("/active", requireAuth, getActive);
router.get("/:id/preview", requireAuth, preview);
router.get("/:id", requireAuth, getById);

export default router;
