import mongoose from "mongoose";

const draftSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true },
    founder: { type: mongoose.Schema.Types.ObjectId, ref: "Founder", required: true },
    founderName: String,
    startupName: String,
    subject: String,
    body: String,
    method: { type: String, enum: ["ai", "template"] },
    status: { type: String, enum: ["draft", "test_sent", "replied", "no_reply"], default: "draft" },
    testSentAt: Date,
    note: String,
  },
  { timestamps: true }
);

draftSchema.index({ clientId: 1, founder: 1 }, { unique: true });

export default mongoose.model("Draft", draftSchema);
