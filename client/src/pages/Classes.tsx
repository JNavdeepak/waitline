import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/Badge";
import { RunJobDialog } from "../components/RunJobDialog";
import { SeatStrip } from "../components/SeatStrip";
import { EmptyState, QueryState } from "../components/States";
import { PageHeader, Table, Td } from "../components/Table";
import { api } from "../lib/api";
import { fmtSchedule } from "../lib/format";
import { useReleaseSeat } from "../lib/mutations";
import type { ClassDto } from "../lib/types";

export default function Classes() {
  const q = useQuery({ queryKey: ["classes"], queryFn: () => api.get<{ data: ClassDto[] }>("/classes").then((r) => r.data) });
  const release = useReleaseSeat();
  const [notify, setNotify] = useState<string>();

  return (
    <>
      <PageHeader title="Classes" sub="Capacity, bookings and waitlist pressure by class." />
      <QueryState q={q} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No classes scheduled" text="Classes appear here once the schedule syncs." />}>
        {(rows) => (
          <Table caption="Classes" heads={["Class", "Schedule", "Capacity", "Booked", "Available", "Waitlist", "Status", ""]}>
            {rows.map((c) => (
              <tr key={c.id}>
                <Td className="font-medium">{c.name}</Td>
                <Td mono>{fmtSchedule(c.startsAt)}</Td>
                <Td mono>{c.capacity}</Td>
                <Td mono><SeatStrip capacity={c.capacity} booked={c.booked} /> {c.booked}</Td>
                <Td mono className="font-semibold">{c.available}</Td>
                <Td mono>{c.waitlistCount}</Td>
                <Td><Badge status={c.status} /></Td>
                <Td className="space-x-2">
                  <Link className="btn btn-ghost btn-sm" to={`/waitlist?classId=${c.id}`}>Waitlist</Link>
                  {c.status === "SEAT_OPEN" && <button className="btn btn-sm" onClick={() => setNotify(c.id)}>Notify</button>}
                  {import.meta.env.DEV && c.status !== "CANCELLED" && c.booked > 0 && (
                    <button className="btn btn-ghost btn-sm" title="Dev only: simulate a cancellation" aria-busy={release.isPending} disabled={release.isPending} onClick={() => release.mutate(c.id)}>{release.isPending ? "Releasing…" : "Release seat"}</button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </QueryState>
      <RunJobDialog key={notify ?? "none"} open={!!notify} classId={notify} onClose={() => setNotify(undefined)} />
    </>
  );
}
