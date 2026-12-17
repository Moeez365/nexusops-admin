import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  superAdminCredentialHash: String,
  expiresAt: { type: Date, required: true, expires: 0 },
});

export default mongoose.model("Session", sessionSchema);
