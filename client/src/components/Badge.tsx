import { cx } from "../lib/format";

type Tone = "ok" | "warn" | "danger" | "info" | "neutral";
const tones: Record<Tone, string> = {
  ok: "bg-ok/10 text-ok", warn: "bg-warn/10 text-warn", danger: "bg-danger/10 text-danger", info: "bg-accent/10 text-accent", neutral: "bg-soft text-ink",
};
const map: Record<string, [Tone, string]> = {
  DELIVERED: ["ok", "Delivered"], NOTIFIED: ["ok", "Notified"], COMPLETED: ["ok", "Completed"], OPEN: ["ok", "Open"], CLAIMED: ["ok", "Claimed"],
  WAITING: ["warn", "Waiting"], QUEUED: ["warn", "Queued"], SCHEDULED: ["warn", "Scheduled"],
  FAILED: ["danger", "Failed"], CANCELLED: ["danger", "Cancelled"],
  RUNNING: ["info", "Running"], SEAT_OPEN: ["info", "Seat open"],
  FULL: ["neutral", "Full"], EXPIRED: ["neutral", "Expired"], REMOVED: ["neutral", "Removed"],
};

/** The dot shape carries meaning too (ring = pending, square = failed), so status never relies on color alone. */
export function Badge({ status }: { status: string }) {
  const [tone, label] = map[status] ?? ["neutral", status];
  const dot = tone === "warn" ? "ring-[1.5px] ring-inset ring-current" : tone === "danger" ? "rounded-[2px] bg-current" : "rounded-full bg-current";
  return (
    <span className={cx("inline-flex items-center gap-2 rounded-full py-0.5 pl-2 pr-[10px] text-xs font-medium", tones[tone])}>
      <i aria-hidden className={cx("h-2 w-2", tone === "warn" && "rounded-full", dot, status === "RUNNING" && "animate-pulse")} />
      {label}
    </span>
  );
}
