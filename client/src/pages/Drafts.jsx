import { useEffect, useRef, useState } from "react";
import { request, STATUS } from "../lib/api.js";
import { toast } from "../lib/toast.js";
import { Avatar, CHECK, Icon, StatusPill } from "../components/ui.jsx";

const field = "mt-1.5 w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm font-normal placeholder:text-stone-400 focus:border-green-600";
const btn = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium";
const outline = `${btn} border border-green-200 bg-white text-green-900 hover:bg-green-50 disabled:opacity-50`;

export default function Drafts({ apiUrl, founderId, onNavigate }) {
  const [drafts, setDrafts] = useState([]);
  const [current, setCurrent] = useState(null);
  const [saved, setSaved] = useState(null);
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const started = useRef(false);

  const call = (path, method, body) => request(`${apiUrl}/api/drafts${path}`, method, body);
  const adopt = (d) => {
    setCurrent(d);
    setSaved({ subject: d.subject, body: d.body });
  };

  async function run(task, done) {
    setBusy(true);
    setError("");
    try {
      const d = await task();
      if (d) adopt(d);
      setDrafts(await call(""));
      if (done) toast(done);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
    setBusy(false);
  }

  useEffect(() => {
    if (started.current) return; // avoid a double request in development
    started.current = true;
    run(async () => (founderId ? call("", "POST", { founderId }) : (await call(""))[0]));
  }, []);

  const dirty = current && saved && (current.subject !== saved.subject || current.body !== saved.body);
  const edit = (name) => (e) => setCurrent({ ...current, [name]: e.target.value });
  const save = (extra) => call(`/${current._id}`, "PUT", { subject: current.subject, body: current.body, ...extra });

  function pick(d) {
    if (d._id === current._id) return;
    if (dirty && !window.confirm("You have unsaved changes. Switch anyway?")) return;
    adopt(d);
  }

  if (!current) {
    return (
      <div className="rounded-xl border border-green-100 bg-white p-8 text-center">
        <p className="text-sm text-stone-600">
          {busy ? "Writing your draft..." : error || "No drafts yet. Pick a founder in Matches and choose Write email."}
        </p>
        {!busy && (
          <button onClick={() => onNavigate("Matches")} className={`${btn} mt-4 bg-green-700 text-white hover:bg-green-800`}>
            Go to Matches
          </button>
        )}
      </div>
    );
  }

  const validTo = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(to);
  const gmailUrl = "https://mail.google.com/mail/?view=cm&fs=1&" + new URLSearchParams({ to, su: current.subject, body: current.body });
  const words = current.body.trim() ? current.body.trim().split(/\s+/).length : 0;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <ul className="divide-y divide-green-50 overflow-hidden rounded-xl border border-green-100 bg-white">
        {drafts.map((d) => (
          <li key={d._id}>
            <button
              disabled={busy}
              onClick={() => pick(d)}
              aria-current={current._id === d._id}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left ${current._id === d._id ? "bg-green-50 shadow-[inset_3px_0_0_#facc15]" : "hover:bg-green-50/60"}`}
            >
              <Avatar name={d.founderName} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{d.founderName}</span>
                <span className="block truncate text-xs text-stone-500">{d.startupName}</span>
              </span>
              <StatusPill status={d.status} />
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-5">
        <section className="rounded-xl border border-green-100 bg-white p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar name={current.founderName} solid />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">To: {current.founderName}, {current.startupName}</p>
              <p className="text-xs text-stone-500">
                {current.method === "ai" ? "Written by AI. Check every claim." : "Written from a template."}
              </p>
            </div>
            <StatusPill status={current.status} />
          </div>

          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium">
              Subject
              <input value={current.subject} onChange={edit("subject")} className={field} />
            </label>
            <label className="block text-sm font-medium">
              <span className="flex justify-between"><span>Email</span><span className="font-normal text-stone-500">{words} words</span></span>
              <textarea rows={12} value={current.body} onChange={edit("body")} className={field} />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              disabled={busy || !dirty}
              onClick={() => run(() => save(), "Draft saved")}
              className={`${btn} ${dirty ? "bg-green-700 text-white hover:bg-green-800" : "border border-green-200 bg-green-50 text-green-800"} disabled:cursor-default`}
            >
              {!dirty && <Icon d={CHECK} className="h-4 w-4" />}
              {dirty ? "Save changes" : "Saved"}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm("Replace this draft? Your edits will be lost.")) {
                  run(() => call("", "POST", { founderId: current.founder, regenerate: true }), "New draft written");
                }
              }}
              className={outline}
            >
              Rewrite
            </button>
            <span className={`flex items-center gap-1.5 text-sm ${dirty ? "text-yellow-800" : "text-green-800"}`}>
              <span className={`h-2 w-2 rounded-full ${dirty ? "bg-yellow-400" : "bg-green-600"}`} />
              {dirty ? "Unsaved changes" : "All changes saved"}
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="font-semibold">Test it on yourself</h2>
          <p className="mt-1 text-sm text-stone-600">
            Founders are never emailed from this app. Enter your own address, send the test from Gmail, then mark it.
          </p>
          <label className="mt-4 block text-sm font-medium">
            Your email address
            <input type="email" value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="you@example.com" className={field} />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {validTo ? (
              <a href={gmailUrl} target="_blank" rel="noreferrer" onClick={() => run(() => save())} className={`${btn} bg-green-700 text-white hover:bg-green-800`}>
                1. Open in Gmail
              </a>
            ) : (
              <button disabled className={`${btn} bg-green-700 text-white opacity-50`}>1. Open in Gmail</button>
            )}
            <button disabled={busy} onClick={() => run(() => save({ status: "test_sent" }), "Marked as test sent")} className={outline}>
              2. I sent the test
            </button>
            {current.testSentAt && (
              <span className="text-sm text-green-800">
                Test sent on {new Date(current.testSentAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
