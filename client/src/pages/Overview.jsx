import { useEffect, useState } from "react";
import { request, STATUS } from "../lib/api.js";

const panel = "rounded-lg border border-stone-200 bg-white";

export default function Overview({ apiUrl, onNavigate, onWrite }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([request(`${apiUrl}/api/matches`), request(`${apiUrl}/api/drafts`)])
      .then(([m, drafts]) => setData({ ...m, drafts }))
      .catch(() => setError(true));
  }, [apiUrl]);

  if (error) return <p className="mt-6 text-sm text-red-700">Could not load the overview. Refresh in a minute.</p>;
  if (!data) return <p className="mt-6 text-sm text-stone-500">Loading. The free server can take a minute to wake.</p>;

  const { matches, drafts, hasProfile } = data;
  const count = (status) => drafts.filter((d) => d.status === status).length;
  const stats = [
    ["Startups", new Set(matches.map((m) => m.startup._id)).size],
    ["Matched founders", matches.filter((m) => m.score > 0).length],
    ["Emails written", drafts.length],
    ["Test sent", drafts.filter((d) => d.testSentAt).length],
    ["Replied", count("replied")],
  ];

  return (
    <div className="mt-5 space-y-5">
      {!hasProfile && (
        <p className="text-sm text-amber-700">
          Start by <button onClick={() => onNavigate("My Profile")} className="underline">adding your background</button>.
        </p>
      )}
      <dl className={`${panel} grid grid-cols-2 divide-stone-200 sm:grid-cols-5 sm:divide-x`}>
        {stats.map(([label, value]) => (
          <div key={label} className="px-4 py-3">
            <dt className="text-sm text-stone-500">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <section className={panel}>
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <h2 className="font-medium">Top matches</h2>
            <button onClick={() => onNavigate("Matches")} className="text-sm text-teal-700">View all</button>
          </div>
          <ul className="divide-y divide-stone-100">
            {matches.slice(0, 5).map((m) => (
              <li key={m._id} className="flex items-center gap-4 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{m.name}, {m.startup.name}</p>
                  <p className="text-stone-500">{m.reasons[0] || "No overlap found yet"}</p>
                </div>
                {hasProfile && (
                  <button onClick={() => onWrite(m._id)} className="rounded-md border border-stone-300 px-3 py-1.5">
                    Write email
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className={panel}>
          <h2 className="border-b border-stone-200 px-4 py-3 font-medium">Recent activity</h2>
          {drafts.length ? (
            <ul className="divide-y divide-stone-100">
              {drafts.slice(0, 5).map((d) => (
                <li key={d._id} className="px-4 py-3 text-sm">
                  <p>{d.founderName}: {STATUS[d.status]}</p>
                  <p className="text-stone-500">
                    {new Date(d.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-stone-500">No activity yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
