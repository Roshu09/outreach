import { Router } from "express";
import mongoose from "mongoose";
import { aiStatus } from "../lib/aiStatus.js";

const router = Router();

router.get("/", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({ api: "ok", database: dbConnected ? "connected" : "disconnected", ai: Boolean(process.env.GROQ_API_KEY), aiLastCall: aiStatus });
});

export default router;
