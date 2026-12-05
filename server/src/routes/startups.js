import { Router } from "express";
import Startup from "../models/Startup.js";
import Founder from "../models/Founder.js";
import { maskEmail } from "../lib/email.js";

const router = Router();

router.get("/", async (req, res) => {
  const [startups, founders] = await Promise.all([
    Startup.find().sort({ name: 1 }).lean(),
    Founder.find().lean(),
  ]);
  res.json(
    startups.map((s) => ({
      ...s,
      // The site is public, so full founder addresses never leave the server
      founders: founders
        .filter((f) => String(f.startup) === String(s._id))
        .map((f) => ({ ...f, email: maskEmail(f.email) })),
    }))
  );
});

export default router;
