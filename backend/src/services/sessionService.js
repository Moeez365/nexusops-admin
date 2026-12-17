import { createHash, randomBytes } from "node:crypto";
import Session from "../models/sessionModel.js";
import User from "../models/userModels.js";
import config from "../config/env.js";
import { superAdminIdentity, superAdminCredentialHash } from "./userService.js";

export const SESSION_DURATION = 8 * 60 * 60 * 1000;
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

export const createSession = async (user) => {
  const token = randomBytes(32).toString("hex");
  await Session.create({
    tokenHash: hashToken(token),
    ...(user._id === "super-admin"
      ? { superAdminCredentialHash: superAdminCredentialHash() }
      : { userId: user._id }),
    expiresAt: new Date(Date.now() + SESSION_DURATION),
  });
  return token;
};

export const getSessionUser = async (token) => {
  if (!/^[a-f0-9]{64}$/.test(token || "")) return null;
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  if (session.superAdminCredentialHash) {
    return config.SUPER_ADMIN_PASSWORD && session.superAdminCredentialHash === superAdminCredentialHash()
      ? superAdminIdentity() : null;
  }
  const user = await User.findById(session.userId);
  return user?.isActive ? user.toObject() : null;
};

export const deleteSession = async (token) => {
  if (/^[a-f0-9]{64}$/.test(token || "")) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
};
