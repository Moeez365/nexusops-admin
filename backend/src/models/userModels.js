import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const USER_ROLES = Object.freeze(["super-admin", "admin", "editor", "manager"]);

const hidePassword = (_document, result) => {
  delete result.password;
  return result;
};

// Dashboard staff accounts. Storefront customers use customerModel.js.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, "Email cannot exceed 254 characters"],
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        "Please provide a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      validate: {
        validator: (value) => Buffer.byteLength(value, "utf8") <= 72,
        message: "Password cannot exceed 72 bytes",
      },
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: "{VALUE} is not a valid staff role",
      },
      default: "editor",
      required: true,
    },
    avatar: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    lastLogin: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, transform: hidePassword },
    toObject: { virtuals: true, transform: hidePassword },
  },
);

userSchema.index({email:1, role: 1, isActive: 1 });

userSchema.virtual("initials").get(function () {
  return (this.name || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
});

// Create and change passwords through document.save() for validation and hashing.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Authentication queries must explicitly select("+password").
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (typeof candidatePassword !== "string" || !this.password) return false;
  if (Buffer.byteLength(candidatePassword, "utf8") > 72) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Customer already maps to "users"; staff must have a separate collection.
const User = mongoose.model("User", userSchema, "staff_users");

export default User;
