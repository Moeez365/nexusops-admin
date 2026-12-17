import asyncHandler from "../utils/asyncHandler.js";
import { loginUser } from "../services/userService.js";
import { createSession, deleteSession, SESSION_DURATION } from "../services/sessionService.js";
import { SESSION_COOKIE, cookieOptions, readSessionToken } from "../middleware/auth.js";

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.body);
  const token = await createSession(user);
  await deleteSession(readSessionToken(req));
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DURATION });
  res.json({ success: true, data: { user } });
});

export const logout = asyncHandler(async (req, res) => {
  await deleteSession(readSessionToken(req));
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.json({ success: true });
});
