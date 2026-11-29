import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Badge } from "../components/Badge";
import { RunJobDialog } from "../components/RunJobDialog";
import { EmptyState, QueryState } from "../components/States";
import { PageHeader, Table, Td } from "../components/Table";
import { api } from "../lib/api";
import { fmtDate, fmtDuration, fmtTime } from "../lib/format";
import type { JobDto } from "../lib/types";

export default function Jobs() {
  const q = useQuery({ queryKey: ["jobs"], queryFn: () => api.get<{ data: JobDto[] }>("/jobs").then((r) => r.data) });
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageHeader title="Notification jobs" sub="Scheduled and manual runs that turn released seats into SMS notifications."
        action={<button className="btn" onClick={() => setOpen(true)}>Run notification job</button>} />
      <QueryState q={q} isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No jobs have run" text="Run a job to see it listed here." action={<button className="btn" onClick={() => setOpen(true)}>Run notification job</button>} />}>
        {(rows) => (
          <Table caption="Notification jobs" heads={["Job ID", "Class", "Status", "Started", "Duration", "Sent / failed", "Retries", "Error details"]}>
            {rows.map((j) => (
              <tr key={j.id}>
                <Td mono>{j.jobNumber}</Td>
                <Td>{j.className ?? <span className="text-mute">All classes</span>}</Td>
                <Td><Badge status={j.status} /></Td>
                <Td mono>{fmtDate(j.startedAt)} {fmtTime(j.startedAt)}</Td>
                <Td mono>{fmtDuration(j.durationMs)}</Td>
                <Td mono>{j.sent} / {j.failed}</Td>
                <Td mono>{j.retryCount}</Td>
                <Td><div className="max-w-[320px] truncate font-mono text-xs text-mute" title={j.errorDetails ?? ""}>{j.errorDetails ?? "—"}</div></Td>
              </tr>
            ))}
          </Table>
        )}
      </QueryState>
      <RunJobDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
