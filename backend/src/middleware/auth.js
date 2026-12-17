import config from "../config/env.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getSessionUser } from "../services/sessionService.js";

export const SESSION_COOKIE = "nexaops_session";
export const cookieOptions = {
  httpOnly: true, secure: config.NODE_ENV === "production", sameSite: "strict", path: "/api",
};
export const readSessionToken = (req) => (req.headers.cookie || "")
  .split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`))
  ?.slice(SESSION_COOKIE.length + 1);

export const requireAuth = asyncHandler(async (req, res, next) => {
  req.user = await getSessionUser(readSessionToken(req));
  if (!req.user) {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    return res.status(401).json({ success: false, message: "Please sign in to continue" });
  }
  next();
});

// Custom headers cannot be sent by cross-origin HTML forms. CORS does not
// permit credentials; the frontend uses the same-origin /api proxy.
export const requireAuthHeader = (req, res, next) => {
  if (req.get("X-NexaOps-Client") !== "web") {
    return res.status(403).json({ success: false, message: "Invalid authentication request" });
  }
  next();
};

export const createLoginLimiter = () => {
  const attempts = new Map();
  return (req, res, next) => {
    const now = Date.now();
    for (const [key, entry] of attempts) {
      if (entry.expires <= now) attempts.delete(key);
    }
    const key = req.ip;
    const entry = attempts.get(key) || { count: 0, expires: now + 15 * 60 * 1000 };
    if (entry.count >= 20 || (!attempts.has(key) && attempts.size >= 10000)) {
      res.set("Retry-After", String(Math.ceil((entry.expires - now) / 1000)));
      return res.status(429).json({ success: false, message: "Too many sign-in attempts. Please try again later." });
    }
    entry.count += 1;
    attempts.set(key, entry);
    next();
  };
};
