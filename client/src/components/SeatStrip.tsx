import { cx } from "../lib/format";

export function SeatStrip({ capacity, booked }: { capacity: number; booked: number }) {
  return (
    <span role="img" aria-label={`${booked} of ${capacity} seats booked`} className="inline-flex max-w-[168px] flex-wrap gap-0.5 align-middle text-accent">
      {Array.from({ length: capacity }, (_, i) => (
        <b key={i} className={cx("h-3 w-1.5 rounded-[1px] border border-current", i < booked && "bg-current")} />
      ))}
    </span>
  );
}
