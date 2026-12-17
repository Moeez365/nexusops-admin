import express from "express";
import { login, logout } from "../controllers/userController.js";
import { requireAuth, requireAuthHeader, createLoginLimiter } from "../middleware/auth.js";

const router = express.Router();
router.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
router.post("/login", requireAuthHeader, createLoginLimiter(), login);
router.get("/me", requireAuth, (req, res) => res.json({ success: true, data: { user: req.user } }));
router.post("/logout", requireAuthHeader, logout);
export default router;
