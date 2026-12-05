import mongoose from "mongoose";

const startupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    website: { type: String, required: true },
    description: String,
    sector: String,
    city: String,
    whyWorkHere: String,
    sources: [String],
    contactEmail: String,
    contactSource: String,
  },
  { timestamps: true }
);

export default mongoose.model("Startup", startupSchema);
