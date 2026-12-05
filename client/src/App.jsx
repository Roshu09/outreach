import { useEffect, useState } from "react";
import Matches from "./pages/Matches.jsx";
import Profile from "./pages/Profile.jsx";
import Drafts from "./pages/Drafts.jsx";
import Overview from "./pages/Overview.jsx";
import Tracker from "./pages/Tracker.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const PAGES = ["Overview", "Matches", "Drafts", "Tracker", "My Profile"];

export default function App() {
  const [page, setPage] = useState("Overview");
  const [draftFor, setDraftFor] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setStatus(data.database === "connected" ? "" : "The database is not connected."))
      .catch(() => setStatus("Cannot reach the API"));
  }, []);

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-stone-200 bg-white p-3 md:w-52 md:shrink-0 md:border-b-0 md:border-r">
        <p className="px-3 py-2 font-semibold">Startup Outreach</p>
        <nav className="mt-2 flex gap-1 overflow-x-auto md:mt-3 md:block md:space-y-1">
          {PAGES.map((name) => (
            <button
              key={name}
              onClick={() => { setDraftFor(null); setPage(name); }}
              aria-current={page === name ? "page" : undefined}
              className={`block shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm md:w-full ${
                page === name ? "bg-teal-50 text-teal-800" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {name}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <h1 className="text-2xl font-semibold">{page}</h1>
        {status && <p className="mt-2 text-sm text-amber-700">{status}</p>}
        {page === "Overview" && (
          <Overview
            apiUrl={API_URL}
            onNavigate={setPage}
            onWrite={(id) => { setDraftFor(id); setPage("Drafts"); }}
          />
        )}
        {page === "Tracker" && <Tracker apiUrl={API_URL} />}
        {page === "Matches" && (
          <Matches apiUrl={API_URL} onWrite={(id) => { setDraftFor(id); setPage("Drafts"); }} />
        )}
        {page === "Drafts" && <Drafts apiUrl={API_URL} founderId={draftFor} />}
        {page === "My Profile" && <Profile apiUrl={API_URL} />}
      </main>
    </div>
  );
}
