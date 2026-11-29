import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api";
import { fmtSchedule } from "../lib/format";
import { useRunJob } from "../lib/mutations";
import type { ClassDto } from "../lib/types";
import { Modal } from "./Modal";

export function RunJobDialog({ open, onClose, classId: preset }: { open: boolean; onClose: () => void; classId?: string }) {
  const classes = useQuery({ queryKey: ["classes"], queryFn: () => api.get<{ data: ClassDto[] }>("/classes").then((r) => r.data), enabled: open });
  const [classId, setClassId] = useState(preset ?? "");
  const run = useRunJob();
  const go = () => run.mutate(classId || undefined, { onSettled: onClose });

  return (
    <Modal open={open} onClose={onClose} title="Run notification job"
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={run.isPending} onClick={go}>{run.isPending ? "Running…" : "Run job"}</button></>}>
      <div className="grid gap-u">
        <p className="rounded border-l-[3px] border-accent bg-soft p-3 text-xs">Twilio mock mode: no real SMS is sent.</p>
        <div>
          <label htmlFor="job-class" className="mb-1 block text-xs font-semibold">Scope</label>
          <select id="job-class" className="field" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">All classes with open seats</option>
            {classes.data?.filter((c) => c.status === "SEAT_OPEN").map((c) => <option key={c.id} value={c.id}>{c.name} · {fmtSchedule(c.startsAt)}</option>)}
          </select>
        </div>
      </div>
    </Modal>
  );
}
