export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const fmtSchedule = (iso: string) =>
  `${new Date(iso).toLocaleDateString("en-US", { weekday: "short" })} · ${fmtTime(iso)}`;
export const fmtDuration = (ms: number | null) => (ms === null ? "—" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
