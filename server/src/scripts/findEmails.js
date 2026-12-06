import "dotenv/config";
import { resolveMx } from "node:dns/promises";
import mongoose from "mongoose";
import Startup from "../models/Startup.js";
import Founder from "../models/Founder.js";
import { domainOf } from "../lib/email.js";
import { crawlSite } from "../lib/crawl.js";
import { assign, companyHits, priorOrder } from "../lib/discovery.js";

const headers = { "User-Agent": "StartupOutreachStudentProject/1.0" };
const get = (url) => fetch(url, { headers, signal: AbortSignal.timeout(8000) });
const pause = () => new Promise((resolve) => setTimeout(resolve, 400));

async function hasMx(domain) {
  try {
    return (await resolveMx(domain)).some((r) => r.exchange && r.exchange !== ".");
  } catch {
    return false;
  }
}

await mongoose.connect(process.env.MONGODB_URI);
const started = Date.now();

// Pass 1: read every company's public pages and note which address formats they use
const sites = [];
for (const startup of await Startup.find()) {
  const domain = domainOf(startup.website);
  const [mx, crawl, founders] = await Promise.all([
    hasMx(domain),
    crawlSite(startup.website, domain, get, pause),
    Founder.find({ startup: startup._id }),
  ]);
  const hits = companyHits(founders, crawl.emails);
  sites.push({ startup, domain, mx, ...crawl, founders, hits });
  console.log(`${startup.name}: MX ${mx ? "yes" : "no"}, ${crawl.emails.size} address(es), ${crawl.social.length} profile link(s), ${hits.length} founder address(es)`);
}

// Formats seen across all companies decide the order we try them where a company shows nothing
const order = priorOrder(sites.flatMap((s) => s.hits));
console.log("Format order learned from all companies:", order.join(", "));

// Pass 2: decide what to store for each founder
const totals = { public: 0, inferred: 0, guessed: 0, unknown: 0, linkedin: 0, twitter: 0 };
for (const site of sites) {
  for (const founder of site.founders) {
    // Never overwrite an address already confirmed as public
    if (founder.emailConfidence === "public" && founder.email) {
      totals.public++;
    } else {
      const result = assign({ founder, domain: site.domain, hasMx: site.mx, hits: site.hits, social: site.social, order });
      founder.set(result);
      await founder.save();
      totals[founder.emailConfidence]++;
    }
    if (founder.linkedin) totals.linkedin++;
    if (founder.twitter) totals.twitter++;
  }
  const shared = [...site.emails.keys()].find((e) => !site.hits.some((h) => h.email === e));
  site.startup.contactEmail = shared || "";
  site.startup.contactSource = shared ? site.emails.get(shared) : "";
  await site.startup.save();
}

console.log("Founders:", totals, `in ${Math.round((Date.now() - started) / 1000)}s`);
await mongoose.disconnect();
