import { useEffect, useState } from "react";

export default function Matches({ apiUrl }) {
  const [startups, setStartups] = useState([]);
  const [state, setState] = useState("loading");

  useEffect(() => {
    fetch(`${apiUrl}/api/startups`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setStartups(data);
        setState("ready");
      })
      .catch(() => setState("error"));
  }, [apiUrl]);

  if (state === "loading") return <p className="mt-4 text-sm text-stone-500">Loading startups...</p>;
  if (state === "error") return <p className="mt-4 text-sm text-red-700">Could not load startups.</p>;
  if (!startups.length) return <p className="mt-4 text-sm text-stone-500">No startups yet.</p>;

  return (
    <div className="mt-6 overflow-x-auto rounded-lg border border-stone-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-stone-200 text-stone-500">
          <tr>
            {["Startup", "Sector", "City", "Founders and email"].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {startups.map((s) => (
            <tr key={s._id}>
              <td className="px-4 py-3">
                <a href={s.website} target="_blank" rel="noreferrer" className="font-medium hover:text-teal-700">
                  {s.name}
                </a>
                <p className="text-stone-500">{s.description}</p>
              </td>
              <td className="px-4 py-3">{s.sector}</td>
              <td className="px-4 py-3">{s.city || "Not confirmed"}</td>
              <td className="px-4 py-3">
                {s.founders.map((f) => (
                  <div key={f._id} className="py-0.5">
                    {f.name}
                    <span className="ml-2 text-stone-500">{f.email}</span>
                    <span className={`ml-2 text-xs ${f.emailConfidence === "public" ? "text-teal-700" : "text-amber-700"}`}>
                      {f.emailConfidence}
                    </span>
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
