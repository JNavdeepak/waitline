import { deriveClassStatus } from "./lib/classStatus";

export const toClassDto = (c: { id: string; name: string; startsAt: Date; capacity: number; booked: number; cancelled: boolean }, waiting: number) => ({
  id: c.id,
  name: c.name,
  startsAt: c.startsAt,
  capacity: c.capacity,
  booked: c.booked,
  available: c.cancelled ? 0 : Math.max(0, c.capacity - c.booked),
  waitlistCount: waiting,
  status: deriveClassStatus({ ...c, waiting }),
});

export const toWaitlistDto = (e: {
  id: string; position: number; status: string; joinedAt: Date; notifiedAt: Date | null;
  customer: { id: string; name: string; phone: string };
  class: { id: string; name: string; startsAt: Date };
}) => ({
  id: e.id, position: e.position, status: e.status, joinedAt: e.joinedAt, notifiedAt: e.notifiedAt,
  customer: { id: e.customer.id, name: e.customer.name, phone: e.customer.phone },
  class: { id: e.class.id, name: e.class.name, startsAt: e.class.startsAt },
});

export const toSmsDto = (s: { id: string; jobId: string | null; toPhone: string; body: string; status: string; attempts: number; lastError: string | null; createdAt: Date }) => ({
  id: s.id, jobId: s.jobId, to: s.toPhone, message: s.body, status: s.status,
  attempts: s.attempts, lastError: s.lastError, createdAt: s.createdAt,
});

export const toJobDto = (j: {
  id: string; number: number; trigger: string; status: string; startedAt: Date; finishedAt: Date | null;
  sent: number; failed: number; retryCount: number; errorDetails: string | null; class?: { name: string } | null;
}) => ({
  id: j.id,
  jobNumber: `JOB-${String(j.number).padStart(5, "0")}`,
  className: j.class?.name ?? null,
  trigger: j.trigger, status: j.status, startedAt: j.startedAt, finishedAt: j.finishedAt,
  durationMs: j.finishedAt ? j.finishedAt.getTime() - j.startedAt.getTime() : null,
  sent: j.sent, failed: j.failed, retryCount: j.retryCount, errorDetails: j.errorDetails,
});
