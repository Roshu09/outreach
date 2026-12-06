import { useEffect, useRef, useState } from "react";
import { request } from "../lib/api.js";
import { Avatar, CHECK, Icon, ScorePill } from "../components/ui.jsx";

const card = "rounded-xl border border-green-100 bg-white";
const CONF = {
  public: ["Public", "bg-green-100 text-green-800"],
  inferred: ["Inferred", "bg-lime-100 text-lime-900"],
  guessed: ["Guessed", "bg-yellow-100 text-yellow-900"],
  unknown: ["Unknown", "bg-stone-100 text-stone-600"],
};

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-green-800">{title}</h3>
      {children}
    </section>
  );
}

function EmailBlock({ person }) {
  const [label, style] = CONF[person.emailConfidence] || CONF.unknown;
  const note = {
    public: "Found on a public company page.",
    inferred: "Built in the format this company already uses for a published address. The domain accepts mail, but this mailbox is not verified.",
    guessed: "Built in the most common startup format. The domain accepts mail, but this mailbox is not verified.",
  }[person.emailConfidence] || "No address found.";
  const others = (person.emailCandidates || []).slice(1);
  const domain = person.email?.split("@")[1];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm">{person.email || "No email found"}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>
      </div>
      <p className="mt-1.5 text-sm text-stone-500">{note} Part of the address is hidden on this public site.</p>
      {person.emailConfidence === "public" && person.emailSource && (
        <a href={person.emailSource} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-medium text-green-800 underline">
          See where it was found
        </a>
      )}
      {person.emailConfidence === "inferred" && person.emailSource && (
        <p className="mt-1 text-sm text-stone-500">{person.emailSource}</p>
      )}
      {others.length > 0 && (
        <p className="mt-2 text-sm text-stone-500">
          Other likely formats:{" "}
          {others.map((c) => (
            <span key={c.pattern} className="mr-1.5 inline-block rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-stone-700">
              {c.pattern}@{domain}
            </span>
          ))}
        </p>
      )}
      {(person.linkedin || person.twitter) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-stone-500">Or reach them on</span>
          {person.linkedin && (
            <a href={person.linkedin} target="_blank" rel="noreferrer" className="rounded-full border border-green-200 px-3 py-1 text-sm font-medium text-green-800 hover:bg-green-50">LinkedIn</a>
          )}
          {person.twitter && (
            <a href={person.twitter} target="_blank" rel="noreferrer" className="rounded-full border border-green-200 px-3 py-1 text-sm font-medium text-green-800 hover:bg-green-50">X</a>
          )}
        </div>
      )}
    </div>
  );
}

export default function Matches({ apiUrl, onWrite }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const detail = useRef(null);

  useEffect(() => {
    request(`${apiUrl}/api/matches`).then(setData).catch(() => setError(true));
  }, [apiUrl]);

  if (error) return <p className="text-sm text-red-700">Could not load matches.</p>;
  if (!data) return <p className="text-sm text-stone-500">Loading matches...</p>;
  if (!data.matches.length) return <p className="text-sm text-stone-500">No founders in the database yet.</p>;

  const sectors = [...new Set(data.matches.map((m) => m.startup.sector).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const list = data.matches.filter(
    (m) =>
      (!sector || m.startup.sector === sector) &&
      `${m.name} ${m.startup.name} ${m.startup.sector} ${m.startup.city}`.toLowerCase().includes(q)
  );
  const person = list.find((m) => m._id === selected) || list[0];

  function pick(id) {
    setSelected(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setTimeout(() => detail.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }

  const control = "rounded-lg border border-green-200 bg-white px-3 py-2 text-sm placeholder:text-stone-400 focus:border-green-600";

  return (
    <div>
      {!data.hasProfile && (
        <p className="mb-4 rounded-lg bg-yellow-50 px-4 py-2.5 text-sm text-yellow-900">
          Add your background in My Profile to rank these founders for you.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, startup or city" aria-label="Search matches" className={`${control} w-full sm:w-72`} />
        <select value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Filter by sector" className={control}>
          <option value="">All sectors</option>
          {sectors.map((s) => <option key={s}>{s}</option>)}
        </select>
        <span className="text-sm text-stone-500">{list.length} of {data.matches.length} founders</span>
      </div>

      {!person ? (
        <p className="text-sm text-stone-500">Nothing matches that filter.</p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <ul className={`${card} divide-y divide-green-50 overflow-y-auto lg:max-h-[calc(100vh-13rem)]`}>
            {list.map((m) => (
              <li key={m._id}>
                <button
                  onClick={() => pick(m._id)}
                  aria-current={person._id === m._id}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left ${
                    person._id === m._id ? "bg-green-50 shadow-[inset_3px_0_0_#facc15]" : "hover:bg-green-50/60"
                  }`}
                >
                  <Avatar name={m.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{m.name}</span>
                      {data.hasProfile && <ScorePill score={m.score} />}
                    </span>
                    <span className="block truncate text-xs text-stone-500">{m.role}, {m.startup.name}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-stone-600">{m.reasons[0] || "No overlap found yet"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <aside ref={detail} className={`${card} scroll-mt-4 p-6 lg:sticky lg:top-6`}>
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={person.name} size="lg" solid />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold tracking-tight">{person.name}</h2>
                <p className="text-sm text-stone-500">{person.role}, {person.startup.name}</p>
                {data.hasProfile && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-stone-600">
                    Match score <ScorePill score={person.score} />
                  </p>
                )}
              </div>
              <button
                disabled={!data.hasProfile}
                onClick={() => onWrite(person._id)}
                className="w-full rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50 sm:w-auto"
              >
                Write email
              </button>
            </div>

            <div className="mt-6 grid gap-6 border-t border-green-100 pt-6 md:grid-cols-2">
              <Section title="Why you match">
                {person.reasons.length ? (
                  <ul className="space-y-2 text-sm">
                    {person.reasons.map((r) => (
                      <li key={r} className="flex gap-2">
                        <Icon d={CHECK} className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                        {r}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-stone-500">No overlap found yet.</p>
                )}
              </Section>
              <Section title="Experience and background">
                {person.background?.length ? (
                  <>
                    <ul className="list-disc space-y-1 pl-4 text-sm">{person.background.map((b) => <li key={b}>{b}</li>)}</ul>
                    <a href={person.backgroundSource} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-green-800 underline">Source</a>
                  </>
                ) : (
                  <p className="text-sm text-stone-500">Not collected yet.</p>
                )}
              </Section>
              <Section title="Company">
                <p className="text-sm">{person.startup.description}</p>
                <p className="mt-1 text-sm text-stone-500">{person.startup.sector}, {person.startup.city || "city not confirmed"}</p>
                {person.startup.whyWorkHere && (
                  <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">
                    <span className="font-semibold">Why work here: </span>{person.startup.whyWorkHere}
                  </p>
                )}
                <a href={person.startup.website} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-medium text-green-800 underline">Visit website</a>
              </Section>
              <Section title="Email">
                <EmailBlock person={person} />
              </Section>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
