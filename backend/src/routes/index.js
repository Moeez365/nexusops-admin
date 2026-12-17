import express from "express";
import uploadRouter from "./upload.js";
import productsRouter from "./products.js";
import collectionsRouter from "./collections.js";
import ordersRouter from "./orders.js";
import settingsRouter from "./settings.js";
import customersRouter from "./customers.js";
import analyticsRouter from "./analytics.js";
import authRouter from "./user.js";
import { requireAuth, requireAuthHeader } from "../middleware/auth.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.send({
    message: "API is ready",
  });
});

router.use("/auth", authRouter);
router.use(requireAuth);
router.use((req, res, next) => ["GET", "HEAD", "OPTIONS"].includes(req.method)
  ? next() : requireAuthHeader(req, res, next));
router.use("/upload", uploadRouter);
router.use("/products", productsRouter);
router.use("/collections", collectionsRouter);
router.use("/orders", ordersRouter);
router.use("/settings", settingsRouter);
router.use("/customers", customersRouter);
// Compatibility alias for existing clients using the former customer endpoint.
router.use("/users", customersRouter);
router.use("/analytics", analyticsRouter);

export default router;
