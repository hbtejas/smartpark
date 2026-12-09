import express from "express";
import { requireAuth, adminOnly } from "../middleware/auth";
import * as userController from "../controllers/user.controller";

const router = express.Router();

router.get("/", requireAuth, adminOnly, userController.getAll);
router.post("/", requireAuth, adminOnly, userController.create);
router.get("/:id", requireAuth, adminOnly, userController.getById);
router.put("/:id", requireAuth, adminOnly, userController.update);
router.delete("/:id", requireAuth, adminOnly, userController.remove);
router.post("/:id/reset-password", requireAuth, userController.resetPassword);

export default router;
