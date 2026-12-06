import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({ api: "ok", database: dbConnected ? "connected" : "disconnected", ai: Boolean(process.env.GROQ_API_KEY) });
});

export default router;
