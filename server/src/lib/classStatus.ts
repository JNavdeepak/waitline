export type ClassStatus = "OPEN" | "SEAT_OPEN" | "FULL" | "CANCELLED";

export function deriveClassStatus(c: { cancelled: boolean; capacity: number; booked: number; waiting: number }): ClassStatus {
  if (c.cancelled) return "CANCELLED";
  if (c.booked >= c.capacity) return "FULL";
  return c.waiting > 0 ? "SEAT_OPEN" : "OPEN";
}
