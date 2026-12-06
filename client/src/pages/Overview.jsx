import { useEffect, useState } from "react";
import { request, STATUS, STATUS_DOT } from "../lib/api.js";
import { Avatar, CHECK, Icon, ScorePill } from "../components/ui.jsx";

const card = "rounded-xl border border-green-100 bg-white";

export default function Overview({ apiUrl, onNavigate, onWrite }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([request(`${apiUrl}/api/matches`), request(`${apiUrl}/api/drafts`)])
      .then(([m, drafts]) => setData({ ...m, drafts }))
      .catch(() => setError(true));
  }, [apiUrl]);

  if (error) return <p className="text-sm text-red-700">Could not load the overview. Refresh in a minute.</p>;
  if (!data) return <p className="text-sm text-stone-500">Loading. The free server can take a minute to wake.</p>;

  const { matches, drafts, hasProfile } = data;
  const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, drafts.filter((d) => d.status === k).length]));
  const tested = drafts.filter((d) => d.testSentAt).length;
  const startups = new Map(matches.map((m) => [m.startup._id, m.startup]));
  const sectors = new Set([...startups.values()].map((s) => s.sector).filter(Boolean));

  const steps = [
    { label: "Add your background", done: hasProfile, go: "My Profile" },
    { label: "Write your first email", done: drafts.length > 0, go: "Matches" },
    { label: "Send a test to yourself", done: tested > 0, go: "Drafts" },
    { label: "Record an outcome", done: counts.replied + counts.no_reply > 0, go: "Tracker" },
  ];
  const finished = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  // How much of the data behind the matches is solid, shown rather than claimed
  const people = matches;
  const confidence = [
    ["public", "Public", "bg-green-700"],
    ["inferred", "Inferred", "bg-lime-500"],
    ["guessed", "Guessed", "bg-yellow-400"],
    ["unknown", "None", "bg-stone-300"],
  ].map(([key, label, dot]) => ({ key, label, dot, n: people.filter((p) => (p.emailConfidence || "unknown") === key).length }));
  const withBackground = people.filter((p) => p.background?.length).length;
  const withProfiles = people.filter((p) => p.linkedin || p.twitter).length;

  const tiles = [
    ["Startups", startups.size, `across ${sectors.size} ${sectors.size === 1 ? "sector" : "sectors"}`, ""],
    ["Founders ranked", matches.length, `at ${startups.size} startups, best fit first`, ""],
    ["Emails written", drafts.length, `${counts.draft} still in draft`, ""],
    ["Tests sent", tested, `${counts.replied} marked replied`, "border-yellow-200 bg-yellow-50"],
  ];

  return (
    <div className="space-y-5">
      <section className={`${card} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-green-800">Getting started</p>
            <p className="mt-1 font-semibold">{finished} of {steps.length} steps done</p>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-green-100 sm:w-48" role="progressbar" aria-valuenow={finished} aria-valuemax={steps.length} aria-label="Setup progress">
            <div className="h-full rounded-full bg-green-600" style={{ width: `${(finished / steps.length) * 100}%` }} />
          </div>
        </div>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => {
            const isNext = s === next;
            return (
              <li key={s.label}>
                <button
                  onClick={() => onNavigate(s.go)}
                  className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm ${
                    s.done ? "border-green-200 bg-green-50 text-green-900" : isNext ? "border-yellow-300 bg-yellow-50" : "border-stone-200 text-stone-500"
                  }`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    s.done ? "bg-green-700 text-white" : isNext ? "bg-yellow-400 text-stone-900" : "bg-stone-100 text-stone-500"
                  }`}>
                    {s.done ? <Icon d={CHECK} className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value, caption, accent]) => (
          <div key={label} className={`rounded-xl border p-4 ${accent || "border-green-100 bg-white"}`}>
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
            <dd className="mt-1.5 text-4xl font-bold tabular-nums tracking-tight text-green-900">{value}</dd>
            <p className="mt-1 text-xs text-stone-500">{caption}</p>
          </div>
        ))}
      </dl>

      <section className={`${card} p-5`}>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-green-800">The data behind the matches</p>
        <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <p className="text-sm font-semibold">How sure we are about each founder email</p>
            <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-stone-100" role="img" aria-label="Founder email confidence">
              {confidence.map((c) => c.n > 0 && <div key={c.key} className={c.dot} style={{ width: `${(c.n / people.length) * 100}%` }} />)}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              {confidence.map((c) => (
                <li key={c.key} className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                  <span className="text-stone-600">{c.label}</span>
                  <span className="font-semibold tabular-nums">{c.n}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-stone-500">Public means published on the company's own page. Inferred and guessed addresses are not mailbox-verified.</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Sourced backgrounds</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-green-900">{withBackground}<span className="text-base font-medium text-stone-400"> / {people.length}</span></dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Public profile links</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-green-900">{withProfiles}<span className="text-base font-medium text-stone-400"> / {people.length}</span></dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className={card}>
          <div className="flex items-center justify-between border-b border-green-100 px-5 py-3.5">
            <h2 className="font-semibold">Top matches</h2>
            <button onClick={() => onNavigate("Matches")} className="text-sm font-medium text-green-800 hover:underline">View all</button>
          </div>
          <ul className="divide-y divide-green-50">
            {matches.slice(0, 5).map((m) => (
              <li key={m._id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm">
                    <span className="truncate font-semibold">{m.name}</span>
                    {hasProfile && <ScorePill score={m.score} />}
                  </p>
                  <p className="truncate text-sm text-stone-500">{m.role}, {m.startup.name}</p>
                  <p className="mt-0.5 truncate text-sm text-stone-600">{m.reasons[0] || "No overlap found yet"}</p>
                </div>
                {hasProfile && (
                  <button onClick={() => onWrite(m._id)} className="shrink-0 rounded-lg border border-green-200 px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-50">
                    Write email
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          <section className={`${card} p-5`}>
            <h2 className="font-semibold">Pipeline</h2>
            {drafts.length ? (
              <>
                <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-stone-100">
                  {Object.keys(STATUS).map((k) => counts[k] > 0 && (
                    <div key={k} className={STATUS_DOT[k]} style={{ width: `${(counts[k] / drafts.length) * 100}%` }} />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {Object.entries(STATUS).map(([k, label]) => (
                    <li key={k} className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${STATUS_DOT[k]}`} />
                      <span className="flex-1 text-stone-600">{label}</span>
                      <span className="font-semibold tabular-nums">{counts[k]}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-stone-500">Nothing in the pipeline yet.</p>
            )}
          </section>

          <section className={card}>
            <h2 className="border-b border-green-100 px-5 py-3.5 font-semibold">Recent activity</h2>
            {drafts.length ? (
              <ul className="divide-y divide-green-50">
                {drafts.slice(0, 4).map((d) => (
                  <li key={d._id} className="flex gap-3 px-5 py-3 text-sm">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[d.status]}`} />
                    <div>
                      <p>{d.founderName}, {d.startupName}</p>
                      <p className="text-stone-500">
                        {STATUS[d.status]} · {new Date(d.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-stone-500">No activity yet.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
