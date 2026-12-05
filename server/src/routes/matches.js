import { Router } from "express";
import Startup from "../models/Startup.js";
import Founder from "../models/Founder.js";
import Profile from "../models/Profile.js";
import { rankFounders } from "../lib/match.js";
import { maskEmail } from "../lib/email.js";

const router = Router();

router.get("/", async (req, res) => {
  const clientId = req.get("x-client-id") || "";
  const profile = clientId ? await Profile.findOne({ clientId }).lean() : null;
  const [startups, founders] = await Promise.all([Startup.find().lean(), Founder.find().lean()]);
  const matches = rankFounders(profile || {}, startups, founders).map((m) => ({ ...m, email: maskEmail(m.email) }));
  res.json({ hasProfile: Boolean(profile), matches });
});

export default router;
