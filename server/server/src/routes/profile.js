import { Router } from "express";
import multer from "multer";
import { readPdfText } from "../lib/pdf.js";
import Profile from "../models/Profile.js";
import { clean, extractProfile } from "../lib/extract.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

// No login yet: each browser has a random ID and can only read its own profile
router.use((req, res, next) => {
  const id = req.get("x-client-id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "Missing client ID" });
  req.clientId = id;
  next();
});

// Simple in-memory limit to protect the free AI quota
const hits = new Map();
function limit(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 8) return res.status(429).json({ error: "Too many uploads. Try again in a few minutes." });
  hits.set(req.ip, [...recent, now]);
  next();
}

router.get("/", async (req, res) => {
  res.json(await Profile.findOne({ clientId: req.clientId }).lean());
});

router.post("/extract", limit, upload.single("cv"), async (req, res) => {
  let cvText = "";
  if (req.file) {
    try {
      cvText = await readPdfText(req.file.buffer);
    } catch {
      return res.status(400).json({ error: "Could not read that file. Upload a PDF." });
    }
    if (!cvText.trim()) return res.status(400).json({ error: "No text found. Scanned PDFs are not supported." });
  }
  const answers = String(req.body?.answers || "").slice(0, 2000);
  if (!cvText && !answers.trim()) return res.status(400).json({ error: "Add a CV or write about yourself." });

  // The file and its raw text are not stored, only the extracted facts
  const { aiNote, ...facts } = await extractProfile(cvText, answers);
  // Never overwrite projects or links the user already saved
  const saved = await Profile.findOne({ clientId: req.clientId }).lean();
  if (saved?.projects?.length) delete facts.projects;
  if (saved?.links?.length) delete facts.links;
  const profile = await Profile.findOneAndUpdate({ clientId: req.clientId }, facts, {
    upsert: true,
    returnDocument: "after",
  });
  // The reason for a fallback is shown once, not stored
  res.json({ ...profile.toObject(), ...(aiNote ? { aiNote } : {}) });
});

router.put("/", async (req, res) => {
  const profile = await Profile.findOneAndUpdate({ clientId: req.clientId }, clean(req.body), {
    upsert: true,
    returnDocument: "after",
  });
  res.json(profile);
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: "File must be a PDF under 2 MB." });
  console.error(err.message);
  res.status(500).json({ error: "Something went wrong. Try again." });
});

export default router;
