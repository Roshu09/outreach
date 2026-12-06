// The nine parts of a profile that emails use. Works on a saved profile or on the edit form.
export const PARTS = [
  ["name", "Name"],
  ["location", "Location"],
  ["lookingFor", "Looking for"],
  ["education", "Education"],
  ["companies", "Past companies"],
  ["skills", "Skills"],
  ["interests", "Interests"],
  ["projects", "Projects"],
  ["links", "Links"],
];

const filled = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" && v.trim() !== "");

export function completion(profile) {
  const missing = PARTS.filter(([key]) => !filled(profile?.[key])).map(([, label]) => label);
  const done = PARTS.length - missing.length;
  return { done, total: PARTS.length, percent: Math.round((done / PARTS.length) * 100), missing };
}
