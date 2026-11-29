import { conflict, notFound } from "../lib/errors";
import { SmsError, type SendSmsInput, type SmsProvider } from "../sms/provider";
import type { JobRecord, JobStore, JobTrigger, OpenClass, SmsRecord } from "./types";

export interface EngineDeps {
  store: JobStore;
  provider: SmsProvider;
}
export interface RunOptions {
  trigger: JobTrigger;
  classId?: string;
  /** Attempts per customer inside this run (default 3). */
  maxAttempts?: number;
  /** Linear backoff between attempts: backoffMs * attempt. Default 0. */
  backoffMs?: number;
  /** IANA zone used to print the class time in the SMS. */
  timeZone?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const describe = (e: unknown) => (e instanceof SmsError ? `${e.code} ${e.message}` : e instanceof Error ? e.message : String(e));

export function buildMessage(cls: Pick<OpenClass, "name" | "startsAt">, customerName: string, timeZone = "UTC"): string {
  // Assembled from parts so the text doesn't change between ICU versions.
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone })
      .formatToParts(cls.startsAt).map((x) => [x.type, x.value]),
  );
  const when = `${p.weekday} ${p.hour}:${p.minute} ${p.dayPeriod}`;
  const first = customerName.trim().split(/\s+/)[0];
  return `Hi ${first}, a spot opened in ${cls.name} (${when}). Reply YES within 15 minutes to claim it.`;
}

type SendOutcome = { ok: true; attempts: number; sid: string } | { ok: false; attempts: number; error: string };

/** Retries transient errors up to maxAttempts; stops at once on a permanent error. */
async function trySend(provider: SmsProvider, input: SendSmsInput, maxAttempts: number, backoffMs: number): Promise<SendOutcome> {
  let attempts = 0;
  let last: unknown;
  while (attempts < maxAttempts) {
    attempts++;
    try {
      const { sid } = await provider.send(input);
      return { ok: true, attempts, sid };
    } catch (err) {
      last = err;
      const retryable = err instanceof SmsError ? err.retryable : true;
      if (!retryable || attempts >= maxAttempts) break;
      if (backoffMs) await sleep(backoffMs * attempts);
    }
  }
  return { ok: false, attempts, error: describe(last) };
}

/**
 * For every class with open seats, texts the next WAITING customers in queue order,
 * one per open seat. Safe to run repeatedly: notified customers are never texted twice
 * and their pending seat is subtracted from the class's open seats.
 */
export async function runNotificationJob({ store, provider }: EngineDeps, opts: RunOptions): Promise<JobRecord> {
  const { maxAttempts = 3, backoffMs = 0, timeZone = "UTC" } = opts;
  const job = await store.createJob({ trigger: opts.trigger, classId: opts.classId });
  let sent = 0, failed = 0, retryCount = 0;
  const errors: string[] = [];

  try {
    for (const cls of await store.findClassesWithOpenSeats(opts.classId)) {
      for (const entry of await store.findWaitingEntries(cls.id, cls.openSeats)) {
        const body = buildMessage(cls, entry.customerName, timeZone);
        const sms = await store.createSms({ jobId: job.id, entryId: entry.id, toPhone: entry.customerPhone, body });
        const r = await trySend(provider, { to: entry.customerPhone, body }, maxAttempts, backoffMs);
        retryCount += r.attempts - 1;
        if (r.ok) {
          await store.updateSms(sms.id, { status: "DELIVERED", attempts: r.attempts, lastError: null, providerSid: r.sid });
          await store.markEntryNotified(entry.id);
          sent++;
        } else {
          await store.updateSms(sms.id, { status: "FAILED", attempts: r.attempts, lastError: r.error });
          failed++;
          errors.push(`${entry.customerPhone}: ${r.error}`);
        }
      }
    }
    return store.finishJob(job.id, {
      status: failed > 0 && sent === 0 ? "FAILED" : "COMPLETED",
      sent, failed, retryCount, errorDetails: errors.join("; ") || null,
    });
  } catch (err) {
    return store.finishJob(job.id, { status: "FAILED", sent, failed, retryCount, errorDetails: describe(err) });
  }
}

/** One manual re-send of a FAILED notification. */
export async function retryNotification({ store, provider }: EngineDeps, smsId: string): Promise<SmsRecord> {
  const sms = await store.getSms(smsId);
  if (!sms) throw notFound("Notification");
  if (sms.status !== "FAILED") throw conflict("NOT_RETRYABLE", "Only failed notifications can be retried");

  const r = await trySend(provider, { to: sms.toPhone, body: sms.body }, 1, 0);
  const attempts = sms.attempts + r.attempts;
  if (r.ok) {
    const updated = await store.updateSms(sms.id, { status: "DELIVERED", attempts, lastError: null, providerSid: r.sid });
    await store.markEntryNotified(sms.entryId);
    return updated;
  }
  return store.updateSms(sms.id, { status: "FAILED", attempts, lastError: r.error });
}
