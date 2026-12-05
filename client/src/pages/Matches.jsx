import { useEffect, useState } from "react";
import { clientId } from "../lib/clientId.js";

const note = "mt-6 text-sm text-stone-500";

function Email({ person }) {
  const tone = person.emailConfidence === "public" ? "text-teal-700" : "text-amber-700";
  return (
    <p className="text-sm">
      {person.email || "No email found"} <span className={`ml-1 text-xs ${tone}`}>{person.emailConfidence}</span>
    </p>
  );
}

function Section({ title, children }) {
  return (
    <section className="border-t border-stone-200 pt-4">
      <h3 className="mb-2 text-sm font-medium text-stone-500">{title}</h3>
      {children}
    </section>
  );
}

export default function Matches({ apiUrl, onWrite }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch(`${apiUrl}/api/matches`, { headers: { "x-client-id": clientId } })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setData)
      .catch(() => setError(true));
  }, [apiUrl]);

  if (error) return <p className="mt-6 text-sm text-red-700">Could not load matches.</p>;
  if (!data) return <p className={note}>Loading matches...</p>;
  if (!data.matches.length) return <p className={note}>No founders in the database yet.</p>;

  const q = query.trim().toLowerCase();
  const list = data.matches.filter((m) =>
    `${m.name} ${m.startup.name} ${m.startup.sector} ${m.startup.city}`.toLowerCase().includes(q)
  );
  const person = list.find((m) => m._id === selected) || list[0];

  return (
    <div className="mt-5">
      {!data.hasProfile && (
        <p className="mb-4 text-sm text-amber-700">Add your background in My Profile to rank these for you.</p>
      )}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter by name, startup, sector or city"
        aria-label="Filter matches"
        className="mb-4 w-full max-w-sm rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
      />
      {!person ? (
        <p className="text-sm text-stone-500">Nothing matches that filter.</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
            {list.map((m) => (
              <li key={m._id}>
                <button
                  onClick={() => setSelected(m._id)}
                  className={`flex w-full gap-4 px-4 py-3 text-left ${person._id === m._id ? "bg-teal-50" : "hover:bg-stone-50"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{m.name}</span>
                    <span className="block text-sm text-stone-500">{m.role}, {m.startup.name}</span>
                    <span className="mt-1 block text-sm text-stone-700">{m.reasons[0] || "No overlap found yet"}</span>
                  </span>
                  {data.hasProfile && <span className="text-sm tabular-nums text-stone-500">{m.score}</span>}
                </button>
              </li>
            ))}
          </ul>

          <aside className="space-y-4 rounded-lg border border-stone-200 bg-white p-5 lg:sticky lg:top-5">
            <div>
              <h2 className="text-lg font-semibold">{person.name}</h2>
              <p className="text-sm text-stone-500">{person.role}, {person.startup.name}</p>
            </div>
            <button
              disabled={!data.hasProfile}
              onClick={() => onWrite(person._id)}
              className="w-full rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              Write email
            </button>
            <Section title="Why you match">
              {person.reasons.length ? (
                <ul className="space-y-1 text-sm">{person.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              ) : (
                <p className="text-sm text-stone-500">No overlap found yet.</p>
              )}
            </Section>
            <Section title="Experience and background">
              {person.background?.length ? (
                <>
                  <ul className="space-y-1 text-sm">{person.background.map((b) => <li key={b}>{b}</li>)}</ul>
                  <a href={person.backgroundSource} target="_blank" rel="noreferrer" className="text-xs text-teal-700 underline">Source</a>
                </>
              ) : (
                <p className="text-sm text-stone-500">Not collected yet.</p>
              )}
            </Section>
            <Section title="Company">
              <p className="text-sm">{person.startup.description}</p>
              <p className="mt-1 text-sm text-stone-500">{person.startup.sector}, {person.startup.city || "city not confirmed"}</p>
              <a href={person.startup.website} target="_blank" rel="noreferrer" className="text-sm text-teal-700 underline">Website</a>
            </Section>
            <Section title="Email">
              <Email person={person} />
            </Section>
          </aside>
        </div>
      )}
    </div>
  );
}
