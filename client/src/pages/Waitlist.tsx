import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "../components/Badge";
import { ConfirmDialog, Modal } from "../components/Modal";
import { EmptyState, QueryState } from "../components/States";
import { PageHeader, Table, Td } from "../components/Table";
import { useToast } from "../components/Toast";
import { logSuccessfulInteraction } from "../lib/analytics";
import { ApiError, api } from "../lib/api";
import { fmtDate, fmtSchedule, fmtTime } from "../lib/format";
import { useRemoveEntry } from "../lib/mutations";
import { isValidPhoneInput, sanitizePhoneInput, sanitizeText } from "../lib/sanitize";
import type { ClassDto, Paged, WaitlistDetailDto, WaitlistDto } from "../lib/types";

const initials = (n: string) => n.split(" ").map((x) => x[0]).join("").slice(0, 2);

export default function Waitlist() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "", classId = params.get("classId") ?? "", status = params.get("status") ?? "";
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p); };

  const classes = useQuery({ queryKey: ["classes"], queryFn: () => api.get<{ data: ClassDto[] }>("/classes").then((r) => r.data) });
  const list = useQuery({
    queryKey: ["waitlist", q, classId, status],
    queryFn: () => api.get<Paged<WaitlistDto>>(`/waitlist?${new URLSearchParams({ pageSize: "50", ...(q && { q }), ...(classId && { classId }), ...(status && { status }) })}`),
    placeholderData: (prev) => prev,
  });
  const [adding, setAdding] = useState(false);
  const [viewId, setViewId] = useState<string>();
  const [removing, setRemoving] = useState<WaitlistDto>();
  const remove = useRemoveEntry();
  const filtered = !!(q || classId || status);

  return (
    <>
      <PageHeader title="Waitlist" sub="Who is waiting, where they sit in the queue, and whether they were notified."
        action={<button className="btn" onClick={() => setAdding(true)}>Add customer</button>} />

      <div className="flex flex-wrap items-center gap-u">
        <div className="min-w-[200px] flex-1"><label htmlFor="q" className="sr-only">Search</label><input id="q" className="field" placeholder="Search name or phone" value={q} onChange={(e) => set("q", e.target.value)} /></div>
        <div><label htmlFor="fc" className="sr-only">Class</label>
          <select id="fc" className="field" value={classId} onChange={(e) => set("classId", e.target.value)}><option value="">All classes</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label htmlFor="fs" className="sr-only">Status</label>
          <select id="fs" className="field" value={status} onChange={(e) => set("status", e.target.value)}><option value="">All statuses</option><option value="WAITING">Waiting</option><option value="NOTIFIED">Notified</option></select></div>
        {filtered && <button className="btn btn-ghost" onClick={() => setParams({})}>Clear filters</button>}
        {list.isFetching && <span role="status" className="text-xs text-mute">Updating results…</span>}
        {list.data && <span className="text-xs text-mute">{list.data.meta.total} customers</span>}
      </div>
      {classes.isError && <p role="alert" className="text-danger">Could not load class filters: {classes.error.message} <button type="button" className="underline" disabled={classes.isFetching} onClick={() => void classes.refetch()}>{classes.isFetching ? "Retrying…" : "Try again"}</button></p>}

      <QueryState q={list} isEmpty={(d) => d.data.length === 0}
        empty={filtered ? <EmptyState title="No customers match" text="Try a different name, phone number or filter." action={<button className="btn btn-ghost" onClick={() => setParams({})}>Clear filters</button>} />
          : <EmptyState title="Nobody is waiting" text="New waitlist sign-ups appear in this queue." action={<button className="btn" onClick={() => setAdding(true)}>Add customer</button>} />}>
        {({ data }) => (
          <Table caption="Waitlist" heads={["Customer", "Phone", "Class", "Position", "Joined", "Notification", ""]}>
            {data.map((w) => (
              <tr key={w.id}>
                <Td><span className="mr-3 inline-grid h-7 w-7 place-items-center rounded-full bg-accent/10 text-[11px] font-medium text-accent">{initials(w.customer.name)}</span><b className="font-medium">{w.customer.name}</b></Td>
                <Td mono>{w.customer.phone}</Td>
                <Td>{w.class.name}</Td>
                <Td mono>#{w.position}</Td>
                <Td mono>{fmtDate(w.joinedAt)}</Td>
                <Td><Badge status={w.status} /></Td>
                <Td className="space-x-2"><button className="btn btn-ghost btn-sm" onClick={() => setViewId(w.id)}>View details</button><button className="btn btn-ghost btn-sm" onClick={() => setRemoving(w)}>Remove</button></Td>
              </tr>
            ))}
          </Table>
        )}
      </QueryState>

      <AddDialog open={adding} classes={classes.data ?? []} onClose={() => setAdding(false)} />
      <DetailDrawer id={viewId} onClose={() => setViewId(undefined)} />
      <ConfirmDialog open={!!removing} title="Remove from waitlist?" confirmLabel="Remove" busy={remove.isPending}
        busyLabel="Removing…"
        body={`${removing?.customer.name} will lose their place in ${removing?.class.name}. Everyone behind them moves up one.`}
        onClose={() => setRemoving(undefined)} onConfirm={() => removing && remove.mutate(removing.id, { onSettled: () => setRemoving(undefined) })} />
    </>
  );
}

function DetailDrawer({ id, onClose }: { id?: string; onClose: () => void }) {
  const q = useQuery({ queryKey: ["waitlist", id], queryFn: () => api.get<{ data: WaitlistDetailDto }>(`/waitlist/${id}`).then((r) => r.data), enabled: !!id });
  const w = q.data;
  return (
    <Modal drawer open={!!id} onClose={onClose} title={w?.customer.name ?? "Customer"} footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}>
      {q.isPending ? <p role="status" aria-busy="true" className="text-mute">Loading…</p> : q.isError ? <div role="alert" className="text-danger"><p>{q.error.message}</p><button className="btn btn-ghost mt-3" disabled={q.isFetching} onClick={() => void q.refetch()}>{q.isFetching ? "Retrying…" : "Try again"}</button></div> : w && (
        <dl className="grid grid-cols-[128px_1fr] gap-x-u gap-y-3">
          <dt className="text-xs text-mute">Phone</dt><dd className="font-mono">{w.customer.phone}</dd>
          <dt className="text-xs text-mute">Class</dt><dd>{w.class.name} · {fmtSchedule(w.class.startsAt)}</dd>
          <dt className="text-xs text-mute">Queue position</dt><dd className="font-mono">#{w.position}</dd>
          <dt className="text-xs text-mute">Joined</dt><dd>{fmtDate(w.joinedAt)}</dd>
          <dt className="text-xs text-mute">Status</dt><dd><Badge status={w.status} /></dd>
          <dt className="text-xs text-mute">Messages</dt>
          <dd className="grid gap-2">{w.notifications.length === 0 ? "No data found. No messages yet." : w.notifications.map((s) => <span key={s.id}><span className="mr-2 font-mono text-xs">{fmtTime(s.createdAt)}</span><Badge status={s.status} /></span>)}</dd>
        </dl>
      )}
    </Modal>
  );
}

function AddDialog({ open, classes, onClose }: { open: boolean; classes: ClassDto[]; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [v, setV] = useState({ name: "", phone: "", classId: "" });
  const [errs, setErrs] = useState<Partial<Record<keyof typeof v, string>>>({});
  const submitting = useRef(false);

  const add = useMutation({
    mutationFn: () => api.post<WaitlistDto>("/waitlist", v),
    onSuccess: (w) => { toast(`${w.customer.name} added to ${w.class.name}`); logSuccessfulInteraction(true); void qc.invalidateQueries(); setV({ name: "", phone: "", classId: "" }); onClose(); },
    onError: (e: Error) => {
      if (e instanceof ApiError && e.details) setErrs(Object.fromEntries(Object.entries(e.details).map(([k, m]) => [k, m[0]])));
      else toast(e.message, "error");
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (submitting.current || add.isPending) return;
    const next: typeof errs = {};
    if (v.name.trim().length < 2) next.name = "Enter the customer’s full name.";
    if (v.name.length > 80) next.name = "Use 80 characters or fewer.";
    if (!isValidPhoneInput(v.phone)) next.phone = "Enter a valid phone number, e.g. +1 415 555 0142.";
    if (!v.classId) next.classId = "Choose a class.";
    setErrs(next);
    if (!Object.keys(next).length) {
      submitting.current = true;
      add.mutate(undefined, { onSettled: () => { submitting.current = false; } });
    }
  };
  const f = (k: keyof typeof v, label: string, input: (p: object) => React.ReactNode) => (
    <div>
      <label htmlFor={`f-${k}`} className="mb-1 block text-xs font-semibold">{label}</label>
      {input({ id: `f-${k}`, "aria-invalid": !!errs[k], "aria-describedby": errs[k] ? `e-${k}` : undefined })}
      {errs[k] && <p id={`e-${k}`} role="alert" className="mt-1 text-xs font-semibold text-danger">{errs[k]}</p>}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="Add customer to waitlist">
      <form onSubmit={submit} noValidate className="grid gap-u">
        {f("name", "Full name", (p) => <input {...p} className="field" maxLength={80} autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: sanitizeText(e.target.value) })} />)}
        {f("phone", "Mobile number", (p) => <input {...p} className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 415 555 0142" value={v.phone} onChange={(e) => setV({ ...v, phone: sanitizePhoneInput(e.target.value) })} />)}
        {f("classId", "Class", (p) => (
          <select {...p} className="field" value={v.classId} onChange={(e) => setV({ ...v, classId: e.target.value })}>
            <option value="">Select a class</option>
            {classes.filter((c) => c.status !== "CANCELLED").map((c) => <option key={c.id} value={c.id}>{c.name} · {fmtSchedule(c.startsAt)}</option>)}
          </select>
        ))}
        <p className="rounded border-l-[3px] border-accent bg-soft p-3 text-xs">The customer must have opted in to SMS. Twilio mock mode only.</p>
        <div className="flex justify-end gap-3"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn" aria-busy={add.isPending} disabled={add.isPending}>{add.isPending ? "Adding…" : "Add to waitlist"}</button></div>
      </form>
    </Modal>
  );
}
