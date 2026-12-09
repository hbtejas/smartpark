import express from "express";
import { login, refresh, me, logout } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";

const router = express.Router();

router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
