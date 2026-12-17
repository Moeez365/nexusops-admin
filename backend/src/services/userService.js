import User from "../models/userModels.js";
import config from "../config/env.js";
import { createHash, timingSafeEqual } from "node:crypto";

export const superAdminIdentity = () => ({
  _id: "super-admin", name: "Admin", role: "super-admin",
});
export const superAdminCredentialHash = () =>
  createHash("sha256").update(config.SUPER_ADMIN_PASSWORD || "").digest("hex");

/**
 * Create a staff account with a password-free response.
 * Callers must authorize staff creation and role assignment.
 */
export const createUser = async (payload = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    const error = new Error("User details must be an object");
    error.statusCode = 400;
    throw error;
  }

  const { name, email, password, role = "editor", avatar, phone } = payload;
  const hasMissingFields = [name, email, password].some(
    (value) => typeof value !== "string" || !value.trim(),
  );

  if (hasMissingFields) {
    const error = new Error(
      "Name, email and password are required and must be strings",
);
    error.statusCode = 400;
    throw error;
  }

  for (const [field, value] of Object.entries({ role, avatar, phone })) {
    if (value !== undefined && typeof value !== "string") {
      const error = new Error(`${field} must be a string`);
      error.statusCode = 400;
      throw error;
    }
  }

  // Do not accept internal flags, IDs, timestamps, or arbitrary request fields.
  const userData = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
    avatar,
    phone,
  };
  // Validate against the schema before making a database query.
  await User.validate(userData);

  const existingUser = await User.findOne({ email: userData.email });
  if (existingUser) {
    const error = new Error(
      "A staff account with this email address already exists",
    );
    error.statusCode = 409;
    throw error;
  }

  // create() runs the model's save hook, including password hashing.
  const newUser = await User.create(userData);
  return newUser.toObject();
};

export const loginUser = async (payload = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    const error = new Error("User details must be an object");
    error.statusCode = 400;
    throw error;
  }

  const { email, password, superAdmin = false } = payload;
  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
      typeof password !== "string" || !password || Buffer.byteLength(password, "utf8") > 72 ||
      typeof superAdmin !== "boolean") {
    throw Object.assign(new Error("Valid credentials are required"), { statusCode: 400 });
  }
  const invalidCredentials = () => Object.assign(
    new Error("Invalid credentials"), { statusCode: 401 },
  );
  if (superAdmin) {
    const candidate = createHash("sha256").update(password).digest();
    const expected = Buffer.from(superAdminCredentialHash(), "hex");
    if (!config.SUPER_ADMIN_PASSWORD || email.trim() !== "admin" || !timingSafeEqual(candidate, expected)) {
      throw invalidCredentials();
    }
    return superAdminIdentity();
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw invalidCredentials();
  }
  user.lastLogin = new Date();
  await User.updateOne({ _id: user._id }, { $set: { lastLogin: user.lastLogin } });
  return user.toObject();
};
