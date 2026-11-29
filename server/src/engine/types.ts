export type SmsStatus = "QUEUED" | "DELIVERED" | "FAILED";
export type JobStatus = "SCHEDULED" | "RUNNING" | "COMPLETED" | "FAILED";
export type JobTrigger = "MANUAL" | "SCHEDULED";

export interface OpenClass {
  id: string;
  name: string;
  startsAt: Date;
  /** capacity - booked - customers already notified and still deciding */
  openSeats: number;
}
export interface WaitingEntry {
  id: string;
  classId: string;
  customerName: string;
  customerPhone: string;
}
export interface SmsRecord {
  id: string;
  jobId: string | null;
  entryId: string;
  toPhone: string;
  body: string;
  status: SmsStatus;
  attempts: number;
  lastError: string | null;
}
export interface SmsPatch {
  status: SmsStatus;
  attempts: number;
  lastError: string | null;
  providerSid?: string | null;
}
export interface JobRecord {
  id: string;
  status: JobStatus;
  sent: number;
  failed: number;
  retryCount: number;
  errorDetails: string | null;
}
export interface JobFinish {
  status: JobStatus;
  sent: number;
  failed: number;
  retryCount: number;
  errorDetails: string | null;
}

/** Everything the notification job needs from persistence. Prisma implements it; tests use memory. */
export interface JobStore {
  createJob(d: { trigger: JobTrigger; classId?: string }): Promise<JobRecord>;
  finishJob(id: string, d: JobFinish): Promise<JobRecord>;
  findClassesWithOpenSeats(classId?: string): Promise<OpenClass[]>;
  findWaitingEntries(classId: string, limit: number): Promise<WaitingEntry[]>;
  createSms(d: { jobId: string | null; entryId: string; toPhone: string; body: string }): Promise<SmsRecord>;
  updateSms(id: string, patch: SmsPatch): Promise<SmsRecord>;
  getSms(id: string): Promise<SmsRecord | null>;
  markEntryNotified(entryId: string): Promise<void>;
}
