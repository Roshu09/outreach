import { STATUS, STATUS_STYLE } from "../lib/api.js";

export const CHECK = "M5 13l4 4L19 7";

export function Icon({ d, className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

export function Avatar({ name, size = "md", solid = false }) {
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg" };
  const tone = solid ? "bg-green-700 text-white" : "bg-green-100 text-green-800";
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${tone} ${sizes[size]}`}>
      {initials(name) || "?"}
    </span>
  );
}

export const ScorePill = ({ score }) => (
  <span title="Match score out of 100" className="inline-flex shrink-0 items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-yellow-900">
    {score}
  </span>
);

export const StatusPill = ({ status }) => (
  <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
    {STATUS[status]}
  </span>
);
