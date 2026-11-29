import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "../components/Badge";
import { ConfirmDialog } from "../components/Modal";
import { EmptyState, QueryState } from "../components/States";
import { PageHeader, Table, Td } from "../components/Table";
import { api } from "../lib/api";
import { fmtDate, fmtTime } from "../lib/format";
import { useRetrySms } from "../lib/mutations";
import type { Paged, SmsDto } from "../lib/types";

export default function Notifications() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const q = useQuery({ queryKey: ["sms", status], queryFn: () => api.get<Paged<SmsDto>>(`/notifications?pageSize=50${status ? `&status=${status}` : ""}`) });
  const retry = useRetrySms();
  const [target, setTarget] = useState<SmsDto>();

  return (
    <>
      <PageHeader title="SMS notifications" sub="Every message the mock Twilio gateway has handled. Failed sends can be retried."
        action={
          <div><label htmlFor="st" className="sr-only">Delivery status</label>
            <select id="st" className="field w-auto" value={status} onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}>
              <option value="">All statuses</option><option value="DELIVERED">Delivered</option><option value="FAILED">Failed</option><option value="QUEUED">Queued</option>
            </select></div>
        } />
      <QueryState q={q} isEmpty={(d) => d.data.length === 0} empty={<EmptyState title="No messages yet" text="Notifications appear here after the first job runs." />}>
        {({ data }) => (
          <Table caption="SMS history" heads={["Phone", "Message", "Delivery", "Attempts", "Sent", ""]}>
            {data.map((s) => (
              <tr key={s.id}>
                <Td mono>{s.to}</Td>
                <Td><div className="max-w-[360px] truncate text-mute" title={s.message}>{s.message}</div>{s.lastError && <small className="text-xs text-danger">{s.lastError}</small>}</Td>
                <Td><Badge status={s.status} /></Td>
                <Td mono>{s.attempts}</Td>
                <Td mono>{fmtDate(s.createdAt)} {fmtTime(s.createdAt)}</Td>
                <Td>{s.status === "FAILED" && <button className="btn btn-ghost btn-sm" onClick={() => setTarget(s)}>Retry</button>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </QueryState>
      <ConfirmDialog open={!!target} title="Retry failed notification?" confirmLabel="Retry SMS" busyLabel="Retrying…" busy={retry.isPending}
        body={`Resend the message to ${target?.to} through the Twilio mock. This counts as another attempt.`}
        onClose={() => setTarget(undefined)} onConfirm={() => target && retry.mutate(target.id, { onSettled: () => setTarget(undefined) })} />
    </>
  );
}
