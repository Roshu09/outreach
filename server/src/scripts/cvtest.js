import "dotenv/config";
import { readFileSync } from "node:fs";
import { readPdfText } from "../lib/pdf.js";
import { extractProfile, redact } from "../lib/extract.js";

// Usage: npm run cvtest -- path/to/cv.pdf
// Shows what the server reads from a CV and what comes back, step by step
const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run cvtest -- path/to/cv.pdf");
  process.exit(1);
}
const text = await readPdfText(readFileSync(file));
console.log(`1. Text read from the PDF: ${text.length} characters`);
console.log("   First 400 characters:\n" + text.slice(0, 400).replace(/^/gm, "   | "));

const key = process.env.GROQ_API_KEY;
console.log(`\n2. Groq key present: ${Boolean(key)}   Model: ${process.env.GROQ_MODEL || "openai/gpt-oss-20b"}`);
if (key) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: "Reply with JSON only: {name, skills (array)} from this CV." }, { role: "user", content: redact(text).slice(0, 3000) }],
    }),
  });
  console.log(`   Groq status: ${res.status}`);
  const body = await res.text();
  console.log("   Reply (first 500 characters): " + body.slice(0, 500));
}

console.log("\n3. Final result the app would save:");
console.log(JSON.stringify(await extractProfile(text, ""), null, 2));
