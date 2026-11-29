import { beforeEach, describe, expect, it } from "vitest";
import { buildMessage, retryNotification, runNotificationJob } from "../src/engine/notificationEngine";
import { TwilioMockProvider } from "../src/sms/twilioMock";
import { MemoryStore } from "./helpers/memoryStore";

let store: MemoryStore;
beforeEach(() => { store = new MemoryStore(); });
const run = (provider: TwilioMockProvider, extra = {}) => runNotificationJob({ store, provider }, { trigger: "MANUAL", maxAttempts: 3, ...extra });

describe("runNotificationJob", () => {
  it("texts waiting customers in queue order, one per open seat", async () => {
    const yoga = store.addClass({ name: "Power Yoga", capacity: 10, booked: 8 }); // 2 open seats
    store.addEntry(yoga.id, "Maya Okafor", "+14155550142");
    store.addEntry(yoga.id, "Daniel Ruiz", "+14155550177");
    store.addEntry(yoga.id, "Jonas Weber", "+14155550112");
    const provider = new TwilioMockProvider();

    const job = await run(provider);

    expect(provider.outbox.map((m) => m.to)).toEqual(["+14155550142", "+14155550177"]);
    expect(job).toMatchObject({ status: "COMPLETED", sent: 2, failed: 0, retryCount: 0, errorDetails: null });
    expect(store.entries.map((e) => e.status)).toEqual(["NOTIFIED", "NOTIFIED", "WAITING"]);
  });

  it("is idempotent: a second run does not text anyone again or over-notify", async () => {
    const c = store.addClass({ name: "Spin 45", capacity: 5, booked: 4 });
    store.addEntry(c.id, "Hana Kimura", "+14155550151");
    store.addEntry(c.id, "Ella Brooks", "+14155550168");
    const provider = new TwilioMockProvider();

    await run(provider);
    const second = await run(provider);

    expect(provider.outbox).toHaveLength(1); // the one open seat is already spoken for
    expect(second).toMatchObject({ sent: 0, failed: 0, status: "COMPLETED" });
  });

  it("skips full and cancelled classes and customers who opted out of SMS", async () => {
    const full = store.addClass({ name: "HIIT", capacity: 5, booked: 5 });
    const cancelled = store.addClass({ name: "Barre", capacity: 5, booked: 0, cancelled: true });
    const open = store.addClass({ name: "Pilates", capacity: 5, booked: 4 });
    store.addEntry(full.id, "A One", "+14155550001");
    store.addEntry(cancelled.id, "B Two", "+14155550002");
    store.addEntry(open.id, "C Three", "+14155550003", false);
    store.addEntry(open.id, "D Four", "+14155550004");
    const provider = new TwilioMockProvider();

    await run(provider);
    expect(provider.outbox.map((m) => m.to)).toEqual(["+14155550004"]);
  });

  it("retries transient errors and records the attempt count", async () => {
    const c = store.addClass({ name: "Pilates", capacity: 3, booked: 2 });
    store.addEntry(c.id, "Tomás Vidal", "+14155550196");
    const provider = new TwilioMockProvider({ rules: { "0196": { code: "30008", message: "Unknown delivery error", retryable: true, failTimes: 2 } } });

    const job = await run(provider);

    expect(store.sms[0]).toMatchObject({ status: "DELIVERED", attempts: 3, lastError: null });
    expect(job).toMatchObject({ status: "COMPLETED", sent: 1, failed: 0, retryCount: 2 });
  });

  it("stops after one attempt on a permanent error and reports it on the job", async () => {
    const c = store.addClass({ name: "HIIT", capacity: 3, booked: 2 });
    store.addEntry(c.id, "Sofia Marin", "+14155550129");
    const provider = new TwilioMockProvider({ rules: { "0129": { code: "21614", message: "Not a mobile number", retryable: false } } });

    const job = await run(provider);

    expect(store.sms[0]).toMatchObject({ status: "FAILED", attempts: 1 });
    expect(store.sms[0]!.lastError).toContain("21614");
    expect(store.entries[0]!.status).toBe("WAITING"); // still first in line for the next run
    expect(job).toMatchObject({ status: "FAILED", sent: 0, failed: 1, retryCount: 0 });
    expect(job.errorDetails).toContain("+14155550129");
  });

  it("marks the job COMPLETED when only some messages fail", async () => {
    const c = store.addClass({ name: "Yoga", capacity: 4, booked: 2 });
    store.addEntry(c.id, "Good Phone", "+14155550142");
    store.addEntry(c.id, "Bad Phone", "+14155550196");
    const provider = new TwilioMockProvider({ rules: { "0196": { code: "30008", message: "Unknown delivery error", retryable: true } } });

    const job = await run(provider);
    expect(job).toMatchObject({ status: "COMPLETED", sent: 1, failed: 1, retryCount: 2 });
  });
});

describe("retryNotification", () => {
  async function failedSms() {
    const c = store.addClass({ name: "Yoga", capacity: 3, booked: 2 });
    store.addEntry(c.id, "Tomás Vidal", "+14155550196");
    await run(new TwilioMockProvider({ rules: { "0196": { code: "30008", message: "Unknown delivery error", retryable: true, failTimes: 3 } } }));
    return store.sms[0]!;
  }

  it("re-sends a failed notification and marks the customer notified", async () => {
    const sms = await failedSms();
    expect(sms.status).toBe("FAILED");

    // fresh provider with no failure rules = the outage is over
    const updated = await retryNotification({ store, provider: new TwilioMockProvider() }, sms.id);

    expect(updated).toMatchObject({ status: "DELIVERED", attempts: 4 });
    expect(store.entries[0]!.status).toBe("NOTIFIED");
  });

  it("rejects notifications that are not failed, or do not exist", async () => {
    const sms = await failedSms();
    await retryNotification({ store, provider: new TwilioMockProvider() }, sms.id);
    const deps = { store, provider: new TwilioMockProvider() };
    await expect(retryNotification(deps, sms.id)).rejects.toMatchObject({ status: 409, code: "NOT_RETRYABLE" });
    await expect(retryNotification(deps, "nope")).rejects.toMatchObject({ status: 404 });
  });
});

describe("buildMessage", () => {
  it("greets by first name and names the class and time in the studio zone", () => {
    const msg = buildMessage({ name: "Power Yoga", startsAt: new Date("2030-01-07T14:00:00Z") }, "Maya Okafor", "America/Los_Angeles");
    expect(msg).toBe("Hi Maya, a spot opened in Power Yoga (Mon 6:00 AM). Reply YES within 15 minutes to claim it.");
  });
});
