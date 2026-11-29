import { useState, type FormEvent } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useOnline } from "../hooks/useOnline";
import { cx } from "../lib/format";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 fill-none stroke-current stroke-[1.6]" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const nav = [
  { to: "/", label: "Dashboard", end: true, d: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" },
  { to: "/classes", label: "Classes", d: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4" },
  { to: "/waitlist", label: "Waitlist", d: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" },
  { to: "/notifications", label: "SMS Notifications", d: "M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12z" },
  { to: "/jobs", label: "Notification Jobs", d: "M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" },
];

export function Layout() {
  const online = useOnline();
  const go = useNavigate();
  const [q, setQ] = useState("");
  const search = (e: FormEvent) => { e.preventDefault(); go(`/waitlist?q=${encodeURIComponent(q)}`); };

  return (
    <div className="grid h-full grid-cols-[64px_1fr] lg:grid-cols-[232px_1fr]">
      <aside className="flex flex-col items-center gap-w overflow-auto border-r border-line bg-bg py-u lg:items-stretch lg:px-u lg:py-w">
        <div className="font-serif text-[22px] leading-none"><span className="hidden lg:inline">Waitline</span><span className="lg:hidden">W</span></div>
        <nav aria-label="Primary" className="grid gap-1">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} title={n.label}
              className={({ isActive }) => cx("flex items-center gap-3 rounded px-4 py-3 font-medium lg:px-3 lg:py-2", isActive ? "bg-soft text-ink shadow-[inset_3px_0_0_rgb(var(--accent))]" : "text-mute hover:bg-soft hover:text-ink")}>
              {icon(n.d)}<span className="hidden lg:inline">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto hidden border-t border-line pt-u text-xs text-mute lg:block"><b className="block text-[13px] text-ink">Twilio sandbox</b>Messages are simulated. Nothing reaches real customers.</p>
      </aside>

      <main className="overflow-auto">
        <header className="sticky top-0 z-10 flex items-center justify-end gap-u border-b border-line bg-bg px-u py-3 lg:px-w">
          <form onSubmit={search} className="w-48 lg:w-64">
            <label htmlFor="gs" className="sr-only">Search customers</label>
            <input id="gs" className="field" placeholder="Search customers…" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <span className="inline-flex items-center gap-2 text-xs font-medium text-mute">
            <i aria-hidden className={cx("h-2 w-2 rounded-full", online ? "bg-ok" : "bg-danger")} />{online ? "Online" : "Offline"}
          </span>
        </header>
        {!online && <div role="alert" className="bg-danger px-u py-3 text-[13px] font-semibold text-surface lg:px-w">You’re offline. Showing last synced data. Retry and run actions are paused until the connection returns.</div>}
        <div className="mx-auto grid max-w-[1200px] content-start gap-w p-u lg:p-w"><Outlet /></div>
      </main>
    </div>
  );
}
