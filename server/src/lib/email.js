export const domainOf = (website) => new URL(website).hostname.replace(/^www\./, "");

export const firstNameOf = (name) => name.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, "");

// Most common startup pattern. It is a guess until proven otherwise.
export const guessEmail = (name, domain) => `${firstNameOf(name)}@${domain}`;

export function extractEmails(html, domain) {
  const found = html.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
  return [...new Set(found.map((e) => e.toLowerCase()))].filter((e) => e.endsWith(`@${domain}`));
}

// True only if the address is clearly this person's: first, first.last or firstlast
export function belongsTo(email, name) {
  const local = email.split("@")[0].replace(/[._-]/g, "");
  const parts = name.toLowerCase().split(/\s+/).map((p) => p.replace(/[^a-z]/g, ""));
  return local === parts[0] || local === parts.join("");
}

// Disallowed paths for all crawlers ("User-agent: *")
export function disallowedPaths(robots) {
  const rules = [];
  let applies = false;
  let inAgents = false;
  for (const raw of robots.split("\n")) {
    const [key, ...rest] = raw.split("#")[0].split(":");
    const field = key.trim().toLowerCase();
    const value = rest.join(":").trim();
    if (field === "user-agent") {
      applies = (inAgents && applies) || value === "*";
      inAgents = true;
    } else if (field) {
      inAgents = false;
      if (applies && field === "disallow" && value) rules.push(value.split("*")[0]);
    }
  }
  return rules;
}

export const maskEmail = (email) => {
  if (!email) return "";
  const [local, domain] = email.split("@");
  return `${local[0]}***@${domain}`;
};
