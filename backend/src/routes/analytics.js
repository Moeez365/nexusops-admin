import express from "express";
import {
  getAnalyticsOverview,
  getAnalyticsDetails,
  triggerDailyRollup,
} from "../controllers/analyticsController.js";

const router = express.Router();

/**
 * ── Dashboard KPI Overview ──
 * GET /api/analytics?range=7D
 */
router.get("/", getAnalyticsOverview);

/**
 * ── Analytics Page Telemetry ──
 * GET /api/analytics/details?period=today|this_month|this_year
 */
router.get("/details", getAnalyticsDetails);

/**
 * ── Manual / Worker Rollup Trigger ──
 * POST /api/analytics/rollup    - Trigger rollup for a dateKey (body: { dateKey: "YYYY-MM-DD" })
 */
router.post("/rollup", triggerDailyRollup);

export default router;

