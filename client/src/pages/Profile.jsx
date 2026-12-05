import { useEffect, useState } from "react";
import { clientId } from "../lib/clientId.js";

const LISTS = [
  ["education", "Education"],
  ["companies", "Past companies"],
  ["skills", "Skills"],
  ["interests", "Interests"],
];
const TEXTS = [
  ["name", "Name"],
  ["location", "Location"],
  ["lookingFor", "Looking for"],
];

// Lists are edited as one item per line
const toForm = (p) => ({
  ...p,
  ...Object.fromEntries(LISTS.map(([key]) => [key, (p[key] || []).join("\n")])),
});

const input = "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
const button = "rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

export default function Profile({ apiUrl }) {
  const [file, setFile] = useState(null);
  const [answers, setAnswers] = useState("");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function call(path, options = {}) {
    const res = await fetch(`${apiUrl}/api/profile${path}`, {
      ...options,
      headers: { "x-client-id": clientId, ...options.headers },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  useEffect(() => {
    call("")
      .then((p) => p && setForm(toForm(p)))
      .catch(() => setMessage("Could not load your profile."));
  }, []);

  async function run(task, done) {
    setBusy(true);
    setMessage("");
    try {
      setForm(toForm(await task()));
      setMessage(done);
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  }

  function extract(e) {
    e.preventDefault();
    const body = new FormData();
    if (file) body.append("cv", file);
    body.append("answers", answers);
    run(() => call("/extract", { method: "POST", body }), "Facts extracted. Check them before saving.");
  }

  // A made-up person, so the flow can be tried without uploading a CV
  function useSample() {
    const sample = {
      name: "Sample Student",
      location: "Bengaluru",
      lookingFor: "Full stack or DevOps internship",
      education: ["MCA (sample)"],
      companies: [],
      skills: ["React", "Node.js", "MongoDB", "Docker", "AWS"],
      interests: ["developer tools", "cloud"],
    };
    run(
      () => call("", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sample) }),
      "Sample profile loaded. Open Matches to see the ranking."
    );
  }

  function save(e) {
    e.preventDefault();
    const body = { ...form };
    for (const [key] of LISTS) body[key] = form[key].split("\n");
    run(
      () => call("", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      "Profile saved."
    );
  }

  return (
    <div className="mt-6 grid max-w-5xl gap-8 lg:grid-cols-2">
      <form onSubmit={extract} className="space-y-4">
        <label className="block text-sm font-medium">
          CV (PDF, up to 2 MB)
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} className={input} />
        </label>
        <label className="block text-sm font-medium">
          About you
          <textarea
            rows={5}
            value={answers}
            onChange={(e) => setAnswers(e.target.value)}
            placeholder="What do you like building? What role and city are you looking for?"
            className={input}
          />
        </label>
        <p className="text-xs text-stone-500">
          Your CV file is not stored. Email and phone patterns are removed before the text is sent to an AI service.
        </p>
        <button disabled={busy} className={button}>{busy ? "Working..." : "Extract facts"}</button>
        {!form && (
          <button type="button" disabled={busy} onClick={useSample} className="ml-3 text-sm text-teal-700 underline">
            Try a sample profile
          </button>
        )}
        {message && <p role="status" className="text-sm text-stone-600">{message}</p>}
      </form>

      {form ? (
        <form onSubmit={save} className="space-y-4 border-stone-200 lg:border-l lg:pl-8">
          {form.method === "basic" && (
            <p className="text-sm text-amber-700">Basic keyword extraction was used. Review carefully.</p>
          )}
          {TEXTS.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium">
              {label}
              <input value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} />
            </label>
          ))}
          {LISTS.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium">
              {label} <span className="font-normal text-stone-500">(one per line)</span>
              <textarea rows={4} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} />
            </label>
          ))}
          <button disabled={busy} className={button}>Save profile</button>
        </form>
      ) : (
        <p className="text-sm text-stone-500">Your extracted facts will appear here.</p>
      )}
    </div>
  );
}
