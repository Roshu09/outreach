// Transparent scoring: no AI, so every point can be explained
const TOPICS = {
  "DevOps and cloud": {
    startup: /devops|kubernetes|observability|infrastructure|cloud|on-call/i,
    user: ["docker", "kubernetes", "aws", "azure", "gcp", "linux", "ci/cd", "devops", "cloud", "kafka"],
  },
  "AI": {
    startup: /\bAI\b|\bML\b|\bLLM\b|agent/i,
    user: ["ai", "llm", "rag", "langchain", "machine learning", "python", "agents"],
  },
  "developer tools": {
    startup: /developer|open-source|low-code|internal tools/i,
    user: ["developer tools", "open source", "react", "node.js", "javascript", "typescript", "next.js", "express"],
  },
  "SaaS products": {
    startup: /saas|platform|commerce|demos/i,
    user: ["saas", "mongodb", "postgresql", "mysql", "rest", "spring boot", "tailwind", "full stack"],
  },
};

const mentions = (text, term) => {
  const escaped = term.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(text);
};

export function scoreStartup(profile, startup) {
  const skills = profile.skills || [];
  const wants = [...(profile.interests || []), profile.lookingFor || ""].join(" | ");
  const about = `${startup.sector} ${startup.description}`;
  let score = 0;
  const reasons = [];

  for (const [topic, rule] of Object.entries(TOPICS)) {
    if (!rule.startup.test(about)) continue;
    const shared = skills.filter((s) => rule.user.includes(s.toLowerCase()));
    const wanted = rule.user.some((term) => mentions(wants, term)) || mentions(wants, topic);
    if (shared.length) {
      score += Math.min(shared.length, 4) * 10;
      reasons.push(`Your ${shared.slice(0, 3).join(", ")} skills relate to their work in ${topic}`);
    }
    if (wanted) {
      score += 15;
      reasons.push(`You mentioned an interest in ${topic}`);
    }
  }

  const places = `${profile.location || ""} ${profile.lookingFor || ""}`;
  if (startup.city && mentions(places, startup.city)) {
    score += 15;
    reasons.push(`They are in ${startup.city}, which you mentioned`);
  }
  return { score: Math.min(score, 100), reasons };
}

const seniority = (role = "") => (/CEO/.test(role) ? 0 : /CTO/.test(role) ? 1 : 2);

export function rankFounders(profile, startups, founders) {
  const byId = new Map(startups.map((s) => [String(s._id), { ...s, ...scoreStartup(profile, s) }]));
  return founders
    .filter((f) => byId.has(String(f.startup)))
    .map((f) => {
      const { score, reasons, ...startup } = byId.get(String(f.startup));
      return { ...f, startup, score, reasons };
    })
    .sort((a, b) => b.score - a.score || seniority(a.role) - seniority(b.role) || a.name.localeCompare(b.name));
}
