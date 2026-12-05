import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true },
    name: String,
    education: [String],
    companies: [String],
    skills: [String],
    interests: [String],
    location: String,
    lookingFor: String,
    method: { type: String, enum: ["ai", "basic"] },
  },
  { timestamps: true }
);

export default mongoose.model("Profile", profileSchema);
