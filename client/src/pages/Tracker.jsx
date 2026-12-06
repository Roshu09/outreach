import { useEffect, useRef, useState } from "react";
import { request, STATUS, STATUS_STYLE } from "../lib/api.js";
import { toast } from "../lib/toast.js";
import { Avatar } from "../components/ui.jsx";

export default function Tracker({ apiUrl, onNavigate }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");
  const [flash, setFlash] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    request(`${apiUrl}/api/drafts`).then(setRows).catch(() => setError(true));
    return () => clearTimeout(timer.current);
  }, [apiUrl]);

  async function update(id, change) {
    try {
      const saved = await request(`${apiUrl}/api/drafts/${id}`, "PUT", change);
      setRows((list) => list.map((r) => (r._id === id ? saved : r)));
      toast(change.status ? `Marked as ${STATUS[change.status].toLowerCase()}` : "Note saved");
      setFlash(id);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setFlash(null), 1600);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  if (error) return <p className="text-sm text-red-700">Could not load the tracker.</p>;
  if (!rows) return <p className="text-sm text-stone-500">Loading...</p>;
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-green-100 bg-white p-8 text-center">
        <p className="text-sm text-stone-600">Nothing to track yet. Write an email from Matches and it appears here.</p>
        <button onClick={() => onNavigate("Matches")} className="mt-4 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800">
          Go to Matches
        </button>
      </div>
    );
  }

  const count = (k) => (k === "all" ? rows.length : rows.filter((r) => r.status === k).length);
  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);
  const th = "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-green-800";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["all", ...Object.keys(STATUS)].map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            aria-pressed={filter === k}
            className={`rounded-full border px-3.5 py-1.5 text-sm ${
              filter === k ? "border-green-700 bg-green-700 font-medium text-white" : "border-green-200 bg-white text-stone-700 hover:bg-green-50"
            }`}
          >
            {k === "all" ? "All" : STATUS[k]} <span className={filter === k ? "text-green-100" : "text-stone-400"}>{count(k)}</span>
          </button>
        ))}
        <span className="ml-auto text-sm text-stone-500">You update statuses yourself. The app does not read your inbox.</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-green-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-green-100 bg-green-50/60">
            <tr>
              {["Founder", "Subject", "Status", "Test sent", "What happened next"].map((h) => <th key={h} className={th}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-green-50">
            {shown.map((r) => (
              <tr key={r._id} className={`transition-colors duration-700 ${flash === r._id ? "bg-yellow-50" : ""}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.founderName} size="sm" />
                    <div>
                      <p className="font-semibold">{r.founderName}</p>
                      <p className="text-stone-500">{r.startupName}</p>
                    </div>
                  </div>
                </td>
                <td className="max-w-56 px-4 py-3 text-stone-700">{r.subject}</td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Status for ${r.founderName}`}
                    value={r.status}
                    onChange={(e) => update(r._id, { status: e.target.value })}
                    className={`rounded-full border-0 px-3 py-1.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}
                  >
                    {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-stone-500">
                  {r.testSentAt ? new Date(r.testSentAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Not yet"}
                </td>
                <td className="px-4 py-3">
                  <input
                    aria-label={`Note for ${r.founderName}`}
                    defaultValue={r.note || ""}
                    onBlur={(e) => e.target.value !== (r.note || "") && update(r._id, { note: e.target.value })}
                    placeholder="Add a note"
                    className="w-full min-w-48 rounded-lg border border-green-100 bg-white px-3 py-1.5 text-sm placeholder:text-stone-400 focus:border-green-600"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
