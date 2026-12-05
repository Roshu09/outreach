import "dotenv/config";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import Startup from "../models/Startup.js";
import Founder from "../models/Founder.js";

const files = ["startups.json", "startups-extra.json"];
const data = (
  await Promise.all(
    files.map(async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), "utf8")))
  )
).flat();

await mongoose.connect(process.env.MONGODB_URI);

// Update by name so IDs stay the same when you run this again
const keep = [];
for (const { founders, ...fields } of data) {
  const startup = await Startup.findOneAndUpdate({ name: fields.name }, fields, {
    upsert: true,
    returnDocument: "after",
  });
  keep.push(startup._id);
  for (const founder of founders) {
    await Founder.updateOne({ startup: startup._id, name: founder.name }, founder, { upsert: true });
  }
  await Founder.deleteMany({ startup: startup._id, name: { $nin: founders.map((f) => f.name) } });
}

// Remove startups you deleted from the file
await Founder.deleteMany({ startup: { $nin: keep } });
await Startup.deleteMany({ _id: { $nin: keep } });

// Founder background, only where a source states it
const backgroundFile = new URL("../data/founder-background.json", import.meta.url);
for (const item of JSON.parse(await readFile(backgroundFile, "utf8"))) {
  const startup = await Startup.findOne({ name: item.startup });
  if (!startup) continue;
  await Founder.updateOne(
    { startup: startup._id, name: item.name },
    { background: item.background, backgroundSource: item.source }
  );
}

console.log(`Seeded ${keep.length} startups`);
await mongoose.disconnect();
