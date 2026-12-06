import { DEFAULT_ORDER, candidateEmails, matchSocial, patternOf } from "./email.js";

// Which founders have a published address, and what format it reveals
export function companyHits(founders, emails) {
  const hits = [];
  for (const f of founders) {
    for (const [email, source] of emails) {
      const pattern = patternOf(email, f.name);
      if (pattern) hits.push({ founder: f.name, email, pattern, source });
    }
  }
  return hits;
}

// Formats seen across all companies, most common first, then the defaults
export function priorOrder(allHits) {
  const counts = {};
  for (const h of allHits) counts[h.pattern] = (counts[h.pattern] || 0) + 1;
  const seen = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return [...new Set([...seen, ...DEFAULT_ORDER])];
}

// Decide what to store for one founder
export function assign({ founder, domain, hasMx, hits, social, order }) {
  const links = matchSocial(social, founder.name);
  const reach = {
    linkedin: links.linkedin?.url || "",
    twitter: links.x?.url || "",
    socialSource: links.linkedin?.source || links.x?.source || "",
  };
  const own = hits.find((h) => h.founder === founder.name);
  if (own) {
    return { ...reach, email: own.email, emailSource: own.source, emailConfidence: "public", emailCandidates: [{ pattern: own.pattern, email: own.email }] };
  }
  if (!hasMx) return { ...reach, email: "", emailSource: "", emailConfidence: "unknown", emailCandidates: [] };

  const learned = [...new Set(hits.map((h) => h.pattern))];
  const emailCandidates = candidateEmails(founder.name, domain, [...learned, ...order]);
  if (!emailCandidates.length) return { ...reach, email: "", emailSource: "", emailConfidence: "unknown", emailCandidates: [] };

  const evidence = hits[0];
  return {
    ...reach,
    email: emailCandidates[0].email,
    emailCandidates,
    emailConfidence: evidence ? "inferred" : "guessed",
    emailSource: evidence
      ? `Same format (${evidence.pattern}) as ${evidence.founder}'s published address: ${evidence.source}`
      : "Most common startup format; the domain accepts mail but the mailbox is not verified",
  };
}
