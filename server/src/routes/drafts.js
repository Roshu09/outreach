import { Router } from "express";
import mongoose from "mongoose";
import Draft from "../models/Draft.js";
import Founder from "../models/Founder.js";
import Startup from "../models/Startup.js";
import Profile from "../models/Profile.js";
import { rankFounders } from "../lib/match.js";
import { writeDraft } from "../lib/draft.js";

const router = Router();
const validId = (id) => mongoose.isValidObjectId(id);

router.use((req, res, next) => {
  req.clientId = req.get("x-client-id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(req.clientId)) return res.status(400).json({ error: "Missing client ID" });
  next();
});

router.get("/", async (req, res) => {
  res.json(await Draft.find({ clientId: req.clientId }).sort({ updatedAt: -1 }).lean());
});

const hits = new Map();

router.post("/", async (req, res) => {
  const { founderId, regenerate } = req.body || {};
  if (!validId(founderId)) return res.status(400).json({ error: "Unknown founder" });
  const key = { clientId: req.clientId, founder: founderId };

  // Opening an existing draft must not overwrite your edits
  const existing = await Draft.findOne(key).lean();
  if (existing && !regenerate) return res.json(existing);

  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 20) return res.status(429).json({ error: "Too many drafts. Try again in a few minutes." });
  hits.set(req.ip, [...recent, now]);

  const profile = await Profile.findOne({ clientId: req.clientId }).lean();
  if (!profile) return res.status(400).json({ error: "Save your profile first." });
  const founder = await Founder.findById(founderId).lean();
  const startup = founder && (await Startup.findById(founder.startup).lean());
  if (!startup) return res.status(404).json({ error: "Unknown founder" });

  const [person] = rankFounders(profile, [startup], [founder]);
  const written = await writeDraft(profile, person);
  const draft = await Draft.findOneAndUpdate(
    key,
    { ...written, founderName: founder.name, startupName: startup.name },
    { upsert: true, returnDocument: "after" }
  );
  res.json(draft);
});

router.put("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ error: "Draft not found" });
  const { subject, body, status, note } = req.body || {};
  const update = {};
  if (typeof subject === "string") update.subject = subject.slice(0, 200);
  if (typeof note === "string") update.note = note.slice(0, 300);
  if (typeof body === "string") update.body = body.slice(0, 3000);
  if (["draft", "test_sent", "replied", "no_reply"].includes(status)) {
    update.status = status;
    if (status === "test_sent") update.testSentAt = new Date();
  }
  const draft = await Draft.findOneAndUpdate({ _id: req.params.id, clientId: req.clientId }, update, {
    returnDocument: "after",
  });
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  res.json(draft);
});

export default router;
