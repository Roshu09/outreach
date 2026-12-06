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

// What the public API may show: addresses are masked, profile links are not
export const publicFounder = (f) => ({
  ...f,
  email: maskEmail(f.email),
  emailCandidates: (f.emailCandidates || []).map((c) => ({ pattern: c.pattern, email: maskEmail(c.email) })),
});

export const maskEmail = (email) => {
  if (!email) return "";
  const [local, domain] = email.split("@");
  return `${local[0]}***@${domain}`;
};

// ---- Email format discovery ----

const letters = (s = "") => s.toLowerCase().replace(/[^a-z]/g, "");

export function nameParts(name = "") {
  const parts = name.trim().split(/\s+/).map(letters).filter(Boolean);
  const first = parts[0] || "";
  // A one-letter surname such as "Alagu M" is not enough to build an address from
  const last = parts.length > 1 && parts[parts.length - 1].length > 1 ? parts[parts.length - 1] : "";
  return { first, last };
}

// Every address format we know how to build, in the order we try them with no other evidence
export const PATTERNS = {
  first: (f) => f,
  "first.last": (f, l) => l && `${f}.${l}`,
  firstlast: (f, l) => l && `${f}${l}`,
  flast: (f, l) => l && `${f[0]}${l}`,
  "f.last": (f, l) => l && `${f[0]}.${l}`,
  first_last: (f, l) => l && `${f}_${l}`,
  firstl: (f, l) => l && `${f}${l[0]}`,
  last: (f, l) => l,
};
export const DEFAULT_ORDER = ["first", "first.last", "firstlast", "flast", "f.last"];

// Which format an address uses for this person, or "" if it is not one of them
export function patternOf(email, name) {
  const { first, last } = nameParts(name);
  if (!first) return "";
  const local = email.split("@")[0].toLowerCase();
  return Object.entries(PATTERNS).find(([, build]) => build(first, last) === local)?.[0] || "";
}

// Candidate addresses for a person, most likely first
export function candidateEmails(name, domain, order = DEFAULT_ORDER, limit = 3) {
  const { first, last } = nameParts(name);
  if (!first) return [];
  const ids = [...new Set([...order, ...DEFAULT_ORDER])];
  const out = [];
  for (const id of ids) {
    const local = PATTERNS[id]?.(first, last);
    if (local) out.push({ pattern: id, email: `${local}@${domain}` });
  }
  return out.slice(0, limit);
}

// ---- Public profile links on a company's own pages ----

const X_RESERVED = new Set(["intent", "share", "home", "i", "search", "hashtag", "login", "explore", "settings"]);

export function extractSocial(html, source) {
  const out = [];
  for (const m of html.matchAll(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([A-Za-z0-9_%-]+)/gi)) {
    out.push({ kind: "linkedin", handle: decodeURIComponent(m[1]), url: `https://www.linkedin.com/in/${m[1]}`, source });
  }
  for (const m of html.matchAll(/https?:\/\/(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]{1,15})(?=["'/?#\s<])/gi)) {
    if (!X_RESERVED.has(m[1].toLowerCase())) out.push({ kind: "x", handle: m[1], url: `https://x.com/${m[1]}`, source });
  }
  return out;
}

// A handle belongs to a person only if it contains both their first and last name
export function matchSocial(links, name) {
  const { first, last } = nameParts(name);
  const hit = (kind) =>
    links.find((l) => {
      if (l.kind !== kind) return false;
      const h = letters(l.handle);
      return last ? h.includes(first) && h.includes(last) : first.length >= 5 && h.startsWith(first);
    });
  return { linkedin: hit("linkedin"), x: hit("x") };
}

// Pages worth reading, taken from a sitemap
export function sitemapPages(xml, origin, limit = 4) {
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
  return urls
    .filter((u) => u.startsWith(origin))
    .map((u) => new URL(u).pathname)
    .filter((p) => /^\/(about|about-us|team|company|people|leadership|founders|contact|contact-us|press|careers)\/?$/i.test(p))
    .slice(0, limit);
}
