import type { JobFinish, JobRecord, JobStore, OpenClass, SmsPatch, SmsRecord, WaitingEntry } from "../../src/engine/types";

interface MClass { id: string; name: string; startsAt: Date; capacity: number; booked: number; cancelled?: boolean }
interface MEntry { id: string; classId: string; name: string; phone: string; position: number; status: "WAITING" | "NOTIFIED"; optIn?: boolean }

/** In-memory JobStore with the same rules as PrismaJobStore. */
export class MemoryStore implements JobStore {
  classes: MClass[] = [];
  entries: MEntry[] = [];
  sms: SmsRecord[] = [];
  jobs: JobRecord[] = [];
  private n = 0;
  private id = (p: string) => `${p}-${++this.n}`;

  addClass(c: Partial<MClass> & { name: string; capacity: number; booked: number }) {
    const cls: MClass = { id: this.id("c"), startsAt: new Date("2030-01-07T14:00:00Z"), ...c };
    this.classes.push(cls);
    return cls;
  }
  addEntry(classId: string, name: string, phone: string, optIn = true) {
    const position = this.entries.filter((e) => e.classId === classId).length + 1;
    const e: MEntry = { id: this.id("e"), classId, name, phone, position, status: "WAITING", optIn };
    this.entries.push(e);
    return e;
  }

  async createJob() {
    const j: JobRecord = { id: this.id("j"), status: "RUNNING", sent: 0, failed: 0, retryCount: 0, errorDetails: null };
    this.jobs.push(j);
    return j;
  }
  async finishJob(id: string, d: JobFinish) {
    const j = this.jobs.find((x) => x.id === id)!;
    Object.assign(j, d);
    return j;
  }
  async findClassesWithOpenSeats(classId?: string): Promise<OpenClass[]> {
    return this.classes
      .filter((c) => !c.cancelled && (!classId || c.id === classId))
      .map((c) => ({
        id: c.id, name: c.name, startsAt: c.startsAt,
        openSeats: c.capacity - c.booked - this.entries.filter((e) => e.classId === c.id && e.status === "NOTIFIED").length,
      }))
      .filter((c) => c.openSeats > 0);
  }
  async findWaitingEntries(classId: string, limit: number): Promise<WaitingEntry[]> {
    return this.entries
      .filter((e) => e.classId === classId && e.status === "WAITING" && e.optIn !== false)
      .sort((a, b) => a.position - b.position)
      .slice(0, limit)
      .map((e) => ({ id: e.id, classId, customerName: e.name, customerPhone: e.phone }));
  }
  async createSms(d: { jobId: string | null; entryId: string; toPhone: string; body: string }) {
    const s: SmsRecord = { id: this.id("s"), status: "QUEUED", attempts: 0, lastError: null, ...d };
    this.sms.push(s);
    return s;
  }
  async updateSms(id: string, patch: SmsPatch) {
    const s = this.sms.find((x) => x.id === id)!;
    Object.assign(s, patch);
    return s;
  }
  async getSms(id: string) {
    return this.sms.find((s) => s.id === id) ?? null;
  }
  async markEntryNotified(entryId: string) {
    this.entries.find((e) => e.id === entryId)!.status = "NOTIFIED";
  }
}
