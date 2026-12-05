import "dotenv/config";
import { resolveMx } from "node:dns/promises";
import mongoose from "mongoose";
import Startup from "../models/Startup.js";
import Founder from "../models/Founder.js";
import { belongsTo, disallowedPaths, domainOf, extractEmails, guessEmail } from "../lib/email.js";

const PAGES = ["/", "/about", "/about-us", "/contact"];
const headers = { "User-Agent": "StartupOutreachStudentProject/1.0" };
const get = (url) => fetch(url, { headers, signal: AbortSignal.timeout(8000) });

async function hasMx(domain) {
  try {
    return (await resolveMx(domain)).some((r) => r.exchange && r.exchange !== ".");
  } catch {
    return false;
  }
}

// Reads a few public pages, only where robots.txt allows it
async function publicEmails(website, domain) {
  const found = new Map(); // email -> page it was seen on
  try {
    const origin = new URL(website).origin;
    const res = await get(`${origin}/robots.txt`);
    if (!res.ok && res.status !== 404) return found;
    const blocked = res.ok ? disallowedPaths(await res.text()) : [];
    for (const path of PAGES) {
      if (blocked.some((rule) => path.startsWith(rule))) continue;
      const page = await get(origin + path).catch(() => null);
      if (!page?.ok) continue;
      for (const email of extractEmails(await page.text(), domain)) {
        if (!found.has(email)) found.set(email, origin + path);
      }
    }
  } catch (err) {
    console.warn(`  could not read ${website}: ${err.message}`);
  }
  return found;
}

await mongoose.connect(process.env.MONGODB_URI);
const totals = { public: 0, guessed: 0, unknown: 0 };
const started = Date.now();

for (const startup of await Startup.find()) {
  const domain = domainOf(startup.website);
  const mx = await hasMx(domain);
  const emails = await publicEmails(startup.website, domain);
  const founders = await Founder.find({ startup: startup._id });

  for (const founder of founders) {
    // Never overwrite an address already confirmed as public
    if (founder.emailConfidence !== "public") {
      const match = [...emails.keys()].find((e) => belongsTo(e, founder.name));
      if (match) {
        Object.assign(founder, { email: match, emailSource: emails.get(match), emailConfidence: "public" });
      } else if (mx) {
        Object.assign(founder, {
          email: guessEmail(founder.name, domain),
          emailSource: "firstname@domain pattern, domain has MX",
          emailConfidence: "guessed",
        });
      } else {
        Object.assign(founder, { email: "", emailSource: "", emailConfidence: "unknown" });
      }
      await founder.save();
    }
    totals[founder.emailConfidence]++;
  }

  const shared = [...emails.keys()].find((e) => !founders.some((f) => belongsTo(e, f.name)));
  startup.contactEmail = shared || "";
  startup.contactSource = shared ? emails.get(shared) : "";
  await startup.save();
  console.log(`${startup.name}: MX ${mx ? "yes" : "no"}, ${emails.size} public address(es)`);
}

console.log("Founders:", totals, `in ${Math.round((Date.now() - started) / 1000)}s`);
await mongoose.disconnect();
