import { useEffect, useState } from "react";
import Matches from "./pages/Matches.jsx";
import Profile from "./pages/Profile.jsx";
import Drafts from "./pages/Drafts.jsx";
import Overview from "./pages/Overview.jsx";
import Tracker from "./pages/Tracker.jsx";
import { Avatar, Icon } from "./components/ui.jsx";
import { request } from "./lib/api.js";
import { completion } from "./lib/completion.js";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const NAV = [
  ["Overview", "M3 11l9-8 9 8M5 10v10h14V10"],
  ["Matches", "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3"],
  ["Drafts", "M3 6h18v12H3zM3 7l9 6 9-6"],
  ["Tracker", "M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"],
];

const TITLES = {
  Overview: ["Overview", "Your outreach at a glance", "Your outreach"],
  Matches: ["Matches", "Founders ranked by how well they fit your background", "Who to write to"],
  Drafts: ["Drafts", "Review and test each email before it goes anywhere", "What to send"],
  Tracker: ["Tracker", "Every conversation in one place", "What happened"],
  "My Profile": ["My profile", "The facts every email is built from", "About you"],
};

const savedPage = () => {
  try {
    const p = localStorage.getItem("page");
    return p in TITLES ? p : "Overview";
  } catch {
    return "Overview";
  }
};

export default function App() {
  const [page, setPage] = useState(savedPage);
  const [draftFor, setDraftFor] = useState(null);
  const [problem, setProblem] = useState("");
  const [profile, setProfile] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setProblem(data.database === "connected" ? "" : "The database is not connected."))
      .catch(() => setProblem("Cannot reach the API. The free server may be waking up, try again in a minute."));
    request(`${API_URL}/api/profile`).then(setProfile).catch(() => {});
  }, []);

  useEffect(() => {
    let timer;
    const show = (e) => {
      setNotice(e.detail);
      clearTimeout(timer);
      timer = setTimeout(() => setNotice(null), 2600);
    };
    window.addEventListener("toast", show);
    return () => {
      window.removeEventListener("toast", show);
      clearTimeout(timer);
    };
  }, []);

  const go = (name) => {
    setDraftFor(null);
    setPage(name);
    try {
      localStorage.setItem("page", name);
    } catch {
      /* private mode: the page is simply not remembered */
    }
  };
  const write = (id) => {
    setDraftFor(id);
    setPage("Drafts");
    try {
      localStorage.setItem("page", "Drafts");
    } catch {
      /* ignore */
    }
  };

  const first = profile?.name?.split(/\s+/)[0];
  const progress = completion(profile);
  const [title, subtitle, eyebrow] = TITLES[page];
  const heading = page === "Overview" && first ? <>Welcome back, <em className="font-semibold not-italic text-green-700">{first}</em></> : title;
  const nav = (active) =>
    `relative flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm md:w-full ${
      active ? "bg-green-50 font-semibold text-green-800" : "text-stone-600 hover:bg-green-50/60"
    }`;

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-green-100 bg-white px-3 py-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:px-4 md:py-5">
        <div className="flex items-center gap-2.5 px-2 pb-2 md:pb-7">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-700">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
          </span>
          <span className="font-bold tracking-tight">Startup Outreach</span>
        </div>

        <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:block md:space-y-1">
          {NAV.map(([name, icon]) => (
            <button key={name} onClick={() => go(name)} aria-current={page === name ? "page" : undefined} className={nav(page === name)}>
              {page === name && <span className="absolute inset-y-2 left-0 hidden w-1 rounded-full bg-yellow-400 md:block" />}
              <Icon d={icon} className="h-[18px] w-[18px]" />
              {name}
            </button>
          ))}
          <button onClick={() => go("My Profile")} aria-current={page === "My Profile" ? "page" : undefined} className={`${nav(page === "My Profile")} md:hidden`}>
            <Icon d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" className="h-[18px] w-[18px]" />
            Profile
          </button>
        </nav>

        <button
          onClick={() => go("My Profile")}
          aria-current={page === "My Profile" ? "page" : undefined}
          className={`mt-auto hidden w-full items-center gap-3 rounded-xl border p-3 text-left md:flex ${
            page === "My Profile" ? "border-green-400 bg-green-100" : "border-green-200 bg-green-50 hover:bg-green-100"
          }`}
        >
          <Avatar name={profile?.name} solid />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{profile?.name || "Add your profile"}</span>
            <span className="flex items-center gap-1.5 text-xs text-green-900">
              <span className={`h-1.5 w-1.5 rounded-full ${progress.done === progress.total ? "bg-green-600" : "bg-yellow-400"}`} />
              {profile ? `Profile ${progress.percent}% complete` : "Not set up yet"}
            </span>
            <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-green-100">
              <span className="block h-full rounded-full bg-green-600" style={{ width: `${progress.percent}%` }} />
            </span>
          </span>
        </button>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-6xl">
          <header className="mb-6">
            <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-green-800">
              <span className="h-px w-6 bg-yellow-400" />
              {eyebrow}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900">{heading}</h1>
            <p className="mt-1.5 text-sm text-stone-500">{subtitle}</p>
          </header>
          {problem && <p className="mb-4 rounded-lg bg-yellow-50 px-4 py-2.5 text-sm text-yellow-900">{problem}</p>}

          {page === "Overview" && <Overview apiUrl={API_URL} onNavigate={go} onWrite={write} />}
          {page === "Matches" && <Matches apiUrl={API_URL} onWrite={write} />}
          {page === "Drafts" && <Drafts apiUrl={API_URL} founderId={draftFor} onNavigate={go} />}
          {page === "Tracker" && <Tracker apiUrl={API_URL} onNavigate={go} />}
          {page === "My Profile" && <Profile apiUrl={API_URL} onProfile={setProfile} />}
        </div>
      </main>

      <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-5 right-5 z-50">
        {notice && (
          <p className={`rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${notice.tone === "error" ? "bg-red-700 text-white" : "bg-green-900 text-white"}`}>
            {notice.message}
          </p>
        )}
      </div>
    </div>
  );
}
