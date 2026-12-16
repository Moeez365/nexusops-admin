import User from "../models/userModels.js";
import config from "../config/env.js";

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

const loginUser = async (payload = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    const error = new Error("User details must be an object");
    error.statusCode = 400;
    throw error;
  }

  const {email, password} = payload;

  if(email == "admin" && password === config.SUPER_ADMIN_PASSWORD ){
    const superAdminPayload = {
      name: "Admin",
      email: "hello@example.com",
      password:config.SUPER_ADMIN_PASSWORD,
      role:"super-admin"
    }

    const findSuperAdmin = await User.findOne({email});

    if(!findSuperAdmin){
      const superAdmin = await User.create(superAdminPayload);
      return superAdmin._id;
    }
    return findSuperAdmin._id;
  }

  const user = User.findOne({email}).select("+password");;
  
  if(!user){
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const comparePassword = await user.comparePassword(password);

  if(!comparePassword){
    const error = new Error("In valid password");
    error.statusCode = 401;
    throw error;
  }

  return user._id;
};
