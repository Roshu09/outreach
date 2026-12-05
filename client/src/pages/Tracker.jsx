import { useEffect, useState } from "react";
import { request, STATUS } from "../lib/api.js";

const field = "rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm";

export default function Tracker({ apiUrl }) {
  const [rows, setRows] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    request(`${apiUrl}/api/drafts`)
      .then(setRows)
      .catch(() => setMessage("Could not load the tracker."));
  }, [apiUrl]);

  async function update(id, change) {
    try {
      const saved = await request(`${apiUrl}/api/drafts/${id}`, "PUT", change);
      setRows((list) => list.map((r) => (r._id === id ? saved : r)));
      setMessage("Saved.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!rows) return <p className="mt-6 text-sm text-stone-500">{message || "Loading..."}</p>;
  if (!rows.length) return <p className="mt-6 text-sm text-stone-500">Nothing to track yet. Write an email from Matches.</p>;

  return (
    <div className="mt-5">
      <p className="mb-3 text-sm text-stone-500">Statuses are updated by you. The app does not read your inbox.</p>
      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              {["Founder", "Subject", "Status", "Test sent on", "What happened next"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((r) => (
              <tr key={r._id}>
                <td className="px-4 py-3">
                  <span className="block font-medium">{r.founderName}</span>
                  <span className="text-stone-500">{r.startupName}</span>
                </td>
                <td className="px-4 py-3">{r.subject}</td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Status for ${r.founderName}`}
                    value={r.status}
                    onChange={(e) => update(r._id, { status: e.target.value })}
                    className={field}
                  >
                    {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-stone-500">
                  {r.testSentAt ? new Date(r.testSentAt).toLocaleDateString("en-IN") : "Not sent"}
                </td>
                <td className="px-4 py-3">
                  <input
                    aria-label={`Note for ${r.founderName}`}
                    defaultValue={r.note || ""}
                    onBlur={(e) => e.target.value !== (r.note || "") && update(r._id, { note: e.target.value })}
                    placeholder="Add a note"
                    className={`${field} w-full min-w-48`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-stone-600">{message}</p>}
    </div>
  );
}
