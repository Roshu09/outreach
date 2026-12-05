import mongoose from "mongoose";

const founderSchema = new mongoose.Schema(
  {
    startup: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
    name: { type: String, required: true, trim: true },
    role: String,
    background: [String],
    backgroundSource: String,
    email: String,
    emailSource: String,
    emailConfidence: { type: String, enum: ["unknown", "guessed", "public"], default: "unknown" },
  },
  { timestamps: true }
);

founderSchema.index({ startup: 1, name: 1 }, { unique: true });

export default mongoose.model("Founder", founderSchema);
