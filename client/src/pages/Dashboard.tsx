import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/Badge";
import { RunJobDialog } from "../components/RunJobDialog";
import { SeatStrip } from "../components/SeatStrip";
import { QueryState } from "../components/States";
import { PageHeader } from "../components/Table";
import { api } from "../lib/api";
import { cx, fmtSchedule, fmtTime } from "../lib/format";
import { useRetrySms } from "../lib/mutations";
import { EMPTY_STATE_MESSAGE } from "../lib/uiMessages";
import type { DashboardDto } from "../lib/types";

export default function Dashboard() {
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<DashboardDto>("/dashboard"), refetchInterval: 15_000 });
  const retry = useRetrySms();
  const [runFor, setRunFor] = useState<string | null | undefined>(undefined); // undefined = closed, null = all classes

  const d = q.data;
  const sub = d ? `${d.stats.availableSeats} seats are open across ${d.openClasses.length} classes, ${d.stats.waitingCustomers} people are waiting, and ${d.stats.smsFailed} messages failed.` : "Loading today’s numbers…";

  return (
    <>
      <PageHeader title="Dashboard" sub={sub} action={<button className="btn" onClick={() => setRunFor(null)}>Run notification job</button>} />
      <QueryState q={q}>
        {({ stats, openClasses, recentActivity, failedNotifications, jobOverview }) => {
          const kpis = [
            { label: "Total classes", value: stats.totalClasses, note: "This week", to: "/classes", bar: "bg-ink" },
            { label: "Active waitlists", value: stats.activeWaitlists, note: `${stats.waitingCustomers} customers queued`, to: "/waitlist", bar: "bg-accent" },
            { label: "Available seats", value: stats.availableSeats, note: "Across all classes", to: "/classes", bar: "bg-ok" },
            { label: "SMS sent", value: stats.smsSent, note: "Delivered", to: "/notifications", bar: "bg-warn" },
            { label: "Failed", value: stats.smsFailed, note: "Need attention", to: "/notifications?status=FAILED", bar: "bg-danger", bad: stats.smsFailed > 0 },
          ];
          return (
            <>
              <div className="grid grid-cols-3 overflow-hidden rounded-md border border-line bg-surface lg:grid-cols-5">
                {kpis.map((k) => (
                  <Link key={k.label} to={k.to} className={cx("relative block border-r border-line px-u pb-u pt-5 last:border-r-0 hover:text-accent", k.bad && "bg-danger/5")}>
                    <span aria-hidden className={cx("absolute inset-x-0 top-0 h-[3px]", k.bar)} />
                    <span className="text-[13px] text-mute">{k.label}</span>
                    <span className={cx("my-1 block font-serif text-[34px] leading-tight tracking-tight", k.bad && "text-danger")}>{k.value}</span>
                    <span className="block text-xs text-mute">{k.note}</span>
                  </Link>
                ))}
              </div>

              <div className="grid gap-w lg:grid-cols-[2fr_1fr]">
                <section className="card">
                  <h2 className="border-b border-line px-u py-3 text-sm font-semibold">Seats open now</h2>
                  {openClasses.length === 0 && <p className="p-u text-mute">{EMPTY_STATE_MESSAGE}. Every seat is booked.</p>}
                  {openClasses.map((c) => (
                    <div key={c.id} className="grid grid-cols-[1.5fr_1fr_auto] items-center gap-u border-b border-line px-u py-3 last:border-0">
                      <span className="font-medium">{c.name}<small className="block text-xs font-normal text-mute">{fmtSchedule(c.startsAt)}</small></span>
                      <span><SeatStrip capacity={c.capacity} booked={c.booked} /><b className="ml-2 font-semibold text-ok">{c.available} open · {c.waitlistCount} waiting</b></span>
                      <button className="btn btn-ghost btn-sm" onClick={() => setRunFor(c.id)}>Notify next</button>
                    </div>
                  ))}
                </section>

                <section className="card">
                  <div className="flex items-center justify-between border-b border-line px-u py-3"><h2 className="text-sm font-semibold">Notification job overview</h2></div>
                  <div role="img" aria-label="Last job runs" className="flex h-16 items-end gap-0.5 p-u">
                    {jobOverview.recent.length === 0 && <span className="text-mute">{EMPTY_STATE_MESSAGE}. No runs yet.</span>}
                    {jobOverview.recent.map((j, i) => <i key={j.id} style={{ height: 28 + ((i * 37) % 36) }} className={cx("min-w-1 flex-1", j.status === "FAILED" ? "bg-danger" : "bg-accent")} />)}
                  </div>
                  <div className="grid grid-cols-2 border-t border-line">
                    <div className="border-r border-line p-u"><small className="block text-xs text-mute">Success rate</small><b className="font-mono text-xl font-medium">{jobOverview.successRate === null ? "—" : `${Math.round(jobOverview.successRate * 100)}%`}</b></div>
                    <div className="p-u"><small className="block text-xs text-mute">Last run</small><b className="font-mono text-xl font-medium">{jobOverview.lastRunAt ? fmtTime(jobOverview.lastRunAt) : "—"}</b></div>
                  </div>
                </section>
              </div>

              <div className="grid gap-w lg:grid-cols-2">
                <section className="card">
                  <h2 className="border-b border-line px-u py-3 text-sm font-semibold">Recent activity</h2>
                  <ul>{recentActivity.length === 0 ? <li className="px-u py-3 text-mute">{EMPTY_STATE_MESSAGE}. No recent activity.</li> : recentActivity.map((a, i) => <li key={i} className="flex gap-u border-b border-line px-u py-3 last:border-0"><time className="w-16 flex-none font-mono text-xs text-mute">{fmtTime(a.at)}</time>{a.text}</li>)}</ul>
                </section>
                <section className="card">
                  <h2 className="border-b border-line px-u py-3 text-sm font-semibold">Needs attention</h2>
                  {failedNotifications.length === 0 && <p className="p-u text-mute">{EMPTY_STATE_MESSAGE}. No failed messages.</p>}
                  <ul>{failedNotifications.map((s) => (
                    <li key={s.id} className="flex items-center gap-u border-b border-line px-u py-3 last:border-0">
                      <span className="flex-1"><span className="font-mono text-xs">{s.to}</span><small className="block text-xs text-mute">{s.lastError}</small></span>
                      <Badge status={s.status} />
                      <button className="btn btn-ghost btn-sm" aria-busy={retry.isPending} disabled={retry.isPending} onClick={() => retry.mutate(s.id)}>{retry.isPending ? "Retrying…" : "Retry"}</button>
                    </li>
                  ))}</ul>
                </section>
              </div>
            </>
          );
        }}
      </QueryState>
      <RunJobDialog key={String(runFor)} open={runFor !== undefined} classId={runFor ?? undefined} onClose={() => setRunFor(undefined)} />
    </>
  );
}
