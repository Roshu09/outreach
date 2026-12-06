import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({ name: String, summary: String, link: String }, { _id: false });

const profileSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true },
    name: String,
    education: [String],
    companies: [String],
    skills: [String],
    interests: [String],
    projects: [projectSchema],
    links: [String],
    location: String,
    lookingFor: String,
    method: { type: String, enum: ["ai", "basic"] },
  },
  { timestamps: true }
);

export default mongoose.model("Profile", profileSchema);
