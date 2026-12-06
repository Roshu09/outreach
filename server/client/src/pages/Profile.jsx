import { useEffect, useState } from "react";
import { clientId } from "../lib/clientId.js";
import { toast } from "../lib/toast.js";
import { completion } from "../lib/completion.js";

const LISTS = [
  ["education", "Education"],
  ["companies", "Past companies"],
  ["skills", "Skills"],
  ["interests", "Interests"],
  ["links", "Links"],
];
const PLACEHOLDERS = { links: "github.com/yourname\nlinkedin.com/in/yourname" };
const TEXTS = [
  ["name", "Name"],
  ["location", "Location"],
  ["lookingFor", "Looking for"],
];

// Lists are edited as one item per line
const toForm = (p) => ({
  ...p,
  projects: (p.projects || []).map((x) => [x.name, x.summary, x.link].filter(Boolean).join(" | ")).join("\n"),
  ...Object.fromEntries(LISTS.map(([key]) => [key, (p[key] || []).join("\n")])),
});

// "Name | what it does | https://link" becomes a project
function parseProject(line) {
  const [name = "", a = "", b = ""] = line.split("|").map((s) => s.trim());
  const isLink = (s) => /^https?:\/\//i.test(s);
  const link = isLink(b) ? b : isLink(a) ? a : "";
  return { name, summary: link === a ? "" : a, link };
}

const card = "rounded-xl border border-green-100 bg-white p-6";
const input = "mt-1.5 w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm font-normal placeholder:text-stone-400 focus:border-green-600";
const primary = "rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50";

export default function Profile({ apiUrl, onProfile }) {
  const [file, setFile] = useState(null);
  const [answers, setAnswers] = useState("");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [snapshot, setSnapshot] = useState("");
  const [savedAt, setSavedAt] = useState(null);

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
      .then((p) => {
        if (!p) return;
        const f = toForm(p);
        setForm(f);
        setSnapshot(JSON.stringify(f));
      })
      .catch(() => setError("Could not load your profile."));
  }, []);

  async function run(task, done) {
    setBusy(true);
    setError("");
    try {
      const profile = await task();
      const f = toForm(profile);
      setForm(f);
      setSnapshot(JSON.stringify(f));
      setSavedAt(new Date());
      onProfile?.(profile);
      toast(done);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
    setBusy(false);
  }

  function extract(e) {
    e.preventDefault();
    const body = new FormData();
    if (file) body.append("cv", file);
    body.append("answers", answers);
    run(() => call("/extract", { method: "POST", body }), "Facts extracted and saved. Check them and edit anything.");
  }

  const put = (body) =>
    call("", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  // A made-up person, so the flow can be tried without uploading a CV
  function useSample() {
    run(
      () =>
        put({
          name: "Sample Student",
          location: "Bengaluru",
          lookingFor: "Full stack or DevOps internship",
          education: ["MCA (sample)"],
          companies: [],
          skills: ["React", "Node.js", "MongoDB", "Docker", "AWS"],
          interests: ["developer tools", "cloud"],
        }),
      "Sample profile loaded"
    );
  }

  function save(e) {
    e.preventDefault();
    const body = { ...form };
    for (const [key] of LISTS) body[key] = form[key].split("\n");
    body.projects = form.projects.split("\n").map(parseProject).filter((p) => p.name);
    run(() => put(body), "Profile saved");
  }

  // Same shape the server will store, so the checklist matches what a save would keep
  const live = form && {
    ...form,
    ...Object.fromEntries(LISTS.map(([key]) => [key, form[key].split("\n").map((s) => s.trim()).filter(Boolean)])),
    projects: form.projects.split("\n").map(parseProject).filter((p) => p.name),
  };
  const progress = completion(live);
  const dirty = form && JSON.stringify(form) !== snapshot;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <form onSubmit={extract} className={`${card} space-y-4`}>
        <div>
          <h2 className="font-semibold">Add your background</h2>
          <p className="mt-1 text-sm text-stone-500">Upload a CV, or just write a few lines.</p>
        </div>
        <label className="block text-sm font-medium">
          CV (PDF, up to 2 MB)
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} className={`${input} file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-green-800`} />
        </label>
        <label className="block text-sm font-medium">
          About you
          <textarea rows={5} value={answers} onChange={(e) => setAnswers(e.target.value)} placeholder="What do you like building? What role and city are you looking for?" className={input} />
        </label>
        <p className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-900">
          Your CV file is not stored. Email and phone patterns are removed before the text goes to an AI service.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className={primary}>{busy ? "Working..." : "Extract facts"}</button>
          {!form && (
            <button type="button" disabled={busy} onClick={useSample} className="text-sm font-medium text-green-800 underline">
              Try a sample profile
            </button>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>

      {form ? (
        <form onSubmit={save} className={`${card} space-y-4`}>
          <div>
            <h2 className="font-semibold">What we extracted</h2>
            <p className="mt-1 text-sm text-stone-500">Correct anything that is wrong. Matches and emails use exactly this.</p>
          </div>
          <div className="rounded-lg border border-green-100 bg-green-50/60 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-green-900">Profile {progress.percent}% complete</span>
              <span className="tabular-nums text-green-800">{progress.done}/{progress.total} sections</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-green-100">
              <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${progress.percent}%` }} />
            </div>
            {progress.missing.length > 0 ? (
              <p className="mt-2 text-xs text-stone-600">
                Still empty: {progress.missing.map((m) => (
                  <span key={m} className="mr-1.5 inline-block rounded-full bg-yellow-100 px-2 py-0.5 font-medium text-yellow-900">{m}</span>
                ))}
              </p>
            ) : (
              <p className="mt-2 text-xs text-green-900">Every section is filled. Emails will use all of it.</p>
            )}
          </div>
          {form.method === "basic" && (
            <p className="rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-900">Basic keyword extraction was used{form.aiNote ? ` (AI unavailable: ${form.aiNote})` : ""}. Review carefully.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {TEXTS.map(([key, label]) => (
              <label key={key} className={`block text-sm font-medium ${key === "lookingFor" ? "sm:col-span-2" : ""}`}>
                {label}
                <input value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} />
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {LISTS.map(([key, label]) => (
              <label key={key} className="block text-sm font-medium">
                {label} <span className="font-normal text-stone-500">(one per line)</span>
                <textarea rows={5} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={PLACEHOLDERS[key]} className={input} />
              </label>
            ))}
          </div>
          <label className="block text-sm font-medium">
            Projects <span className="font-normal text-stone-500">(one per line: Name | what it does | link)</span>
            <textarea
              rows={4}
              value={form.projects}
              onChange={(e) => setForm({ ...form, projects: e.target.value })}
              placeholder="My project | One line on what it does | https://example.com"
              className={input}
            />
          </label>
          <p className="text-xs text-stone-500">Emails mention the two projects closest to each company. Uploading a CV fills this in for you; check it, since only what is here is used.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button disabled={busy || !dirty} className={primary}>
              {busy ? "Saving..." : dirty ? "Save profile" : "Saved"}
            </button>
            {dirty ? (
              <span className="text-sm text-yellow-800">You have unsaved changes</span>
            ) : savedAt ? (
              <span className="text-sm text-green-800">Saved at {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            ) : null}
          </div>
        </form>
      ) : (
        <div className={`${card} text-sm text-stone-500`}>Your extracted facts will appear here.</div>
      )}
    </div>
  );
}
