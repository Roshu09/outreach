import { useEffect, useState } from "react";
import Matches from "./pages/Matches.jsx";
import Profile from "./pages/Profile.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const PAGES = ["Overview", "Matches", "Drafts", "Tracker", "My Profile"];

export default function App() {
  const [page, setPage] = useState("Overview");
  const [status, setStatus] = useState("Checking server...");

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setStatus(`API ${data.api}, database ${data.database}`))
      .catch(() => setStatus("Cannot reach the API"));
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside className="w-52 border-r border-stone-200 bg-white p-3">
        <p className="px-3 py-2 font-semibold">Startup Outreach</p>
        <nav className="mt-3 space-y-1">
          {PAGES.map((name) => (
            <button
              key={name}
              onClick={() => setPage(name)}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm ${
                page === name ? "bg-teal-50 text-teal-800" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {name}
            </button>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-semibold">{page}</h1>
        <p className="mt-2 text-sm text-stone-500">{status}</p>
        {page === "Matches" && <Matches apiUrl={API_URL} />}
        {page === "My Profile" && <Profile apiUrl={API_URL} />}
      </main>
    </div>
  );
}
