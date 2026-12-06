import { disallowedPaths, extractEmails, extractSocial, sitemapPages } from "./email.js";

const BASE_PAGES = ["/", "/about", "/about-us", "/contact", "/contact-us", "/team", "/company", "/careers"];
const MAX_PAGES = 10;

// Reads a few public pages of one company site, only where robots.txt allows it.
// `get` fetches a URL, `pause` waits between requests so we stay polite.
export async function crawlSite(website, domain, get, pause = async () => {}) {
  const emails = new Map(); // address -> page it was seen on
  const social = [];
  try {
    const origin = new URL(website).origin;
    const robots = await get(`${origin}/robots.txt`);
    if (!robots.ok && robots.status !== 404) return { emails, social };
    const blocked = robots.ok ? disallowedPaths(await robots.text()) : [];
    const allowed = (path) => !blocked.some((rule) => path.startsWith(rule));

    const paths = [...BASE_PAGES];
    if (allowed("/sitemap.xml")) {
      const map = await get(`${origin}/sitemap.xml`).catch(() => null);
      if (map?.ok) for (const p of sitemapPages(await map.text(), origin)) if (!paths.includes(p)) paths.push(p);
    }

    for (const path of paths.slice(0, MAX_PAGES)) {
      if (!allowed(path)) continue;
      await pause();
      const page = await get(origin + path).catch(() => null);
      if (!page?.ok) continue;
      const html = await page.text();
      for (const email of extractEmails(html, domain)) if (!emails.has(email)) emails.set(email, origin + path);
      social.push(...extractSocial(html, origin + path));
    }
  } catch (err) {
    console.warn(`  could not read ${website}: ${err.message}`);
  }
  return { emails, social };
}
