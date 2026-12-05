import { useEffect, useRef, useState } from "react";
import { clientId } from "../lib/clientId.js";

const input = "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-normal";
const primary = "rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50";
const secondary = "rounded-md border border-stone-300 bg-white px-4 py-2 text-sm disabled:opacity-50";
const LABELS = { draft: "Draft", test_sent: "Test sent", replied: "Replied", no_reply: "No reply" };

export default function Drafts({ apiUrl, founderId }) {
  const [drafts, setDrafts] = useState([]);
  const [current, setCurrent] = useState(null);
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const started = useRef(false);

  async function call(path, method = "GET", body) {
    const res = await fetch(`${apiUrl}/api/drafts${path}`, {
      method,
      headers: { "x-client-id": clientId, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function run(task, done = "") {
    setBusy(true);
    setMessage("");
    try {
      const draft = await task();
      if (draft) setCurrent(draft);
      setDrafts(await call(""));
      setMessage(done);
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  }

  useEffect(() => {
    if (started.current) return; // avoid a double request in development
    started.current = true;
    run(async () => {
      if (founderId) return call("", "POST", { founderId });
      return (await call(""))[0];
    });
  }, []);

  const edit = (field) => (e) => setCurrent({ ...current, [field]: e.target.value });
  const save = (extra) => call(`/${current._id}`, "PUT", { subject: current.subject, body: current.body, ...extra });

  const validTo = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(to);
  const gmailUrl =
    current &&
    "https://mail.google.com/mail/?view=cm&fs=1&" +
      new URLSearchParams({ to, su: current.subject, body: current.body });

  if (!current) {
    return (
      <p className="mt-6 text-sm text-stone-500">
        {busy ? "Writing..." : message || "No drafts yet. Open Matches and choose Write email."}
      </p>
    );
  }

  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[16rem_1fr]">
      <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
        {drafts.map((d) => (
          <li key={d._id}>
            <button
              disabled={busy}
              onClick={() => { setCurrent(d); setMessage(""); }}
              className={`w-full px-4 py-3 text-left text-sm ${current._id === d._id ? "bg-teal-50" : "hover:bg-stone-50"}`}
            >
              <span className="block font-medium">{d.founderName}</span>
              <span className="block text-stone-500">{d.startupName} · {LABELS[d.status]}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="max-w-2xl space-y-4 rounded-lg border border-stone-200 bg-white p-5">
        <p className="text-sm text-stone-500">
          {current.founderName}, {current.startupName}.{" "}
          {current.method === "ai" ? "Written by AI, check every claim." : "Written from a template."}
        </p>
        <label className="block text-sm font-medium">
          Subject
          <input value={current.subject} onChange={edit("subject")} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Email
          <textarea rows={12} value={current.body} onChange={edit("body")} className={input} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => run(() => save(), "Saved.")} className={primary}>Save</button>
          <button
            disabled={busy}
            onClick={() => {
              if (window.confirm("Replace this draft? Your edits will be lost.")) {
                run(() => call("", "POST", { founderId: current.founder, regenerate: true }), "New draft written.");
              }
            }}
            className={secondary}
          >
            Rewrite
          </button>
        </div>

        <div className="space-y-2 border-t border-stone-200 pt-4">
          <label className="block text-sm font-medium">
            Send a test to your own email
            <input type="email" value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="your address" className={input} />
          </label>
          <p className="text-xs text-stone-500">Founders are never emailed. Enter only your own address.</p>
          <div className="flex flex-wrap items-center gap-2">
            {validTo ? (
              <a href={gmailUrl} target="_blank" rel="noreferrer" onClick={() => run(() => save())} className={secondary}>
                Open in Gmail
              </a>
            ) : (
              <button disabled className={secondary}>Open in Gmail</button>
            )}
            <button disabled={busy} onClick={() => run(() => save({ status: "test_sent" }), "Marked as test sent.")} className={secondary}>
              I sent the test
            </button>
          </div>
        </div>
        {message && <p role="status" className="text-sm text-stone-600">{message}</p>}
      </div>
    </div>
  );
}
