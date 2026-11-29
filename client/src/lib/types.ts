export type ClassStatus = "OPEN" | "SEAT_OPEN" | "FULL" | "CANCELLED";
export type WaitlistStatus = "WAITING" | "NOTIFIED" | "CLAIMED" | "EXPIRED" | "REMOVED";
export type SmsStatus = "QUEUED" | "DELIVERED" | "FAILED";
export type JobStatus = "SCHEDULED" | "RUNNING" | "COMPLETED" | "FAILED";

export interface ClassDto { id: string; name: string; startsAt: string; capacity: number; booked: number; available: number; waitlistCount: number; status: ClassStatus }
export interface SmsDto { id: string; jobId: string | null; to: string; message: string; status: SmsStatus; attempts: number; lastError: string | null; createdAt: string }
export interface WaitlistDto {
  id: string; position: number; status: WaitlistStatus; joinedAt: string; notifiedAt: string | null;
  customer: { id: string; name: string; phone: string };
  class: { id: string; name: string; startsAt: string };
}
export interface WaitlistDetailDto extends WaitlistDto { notifications: SmsDto[] }
export interface JobDto {
  id: string; jobNumber: string; className: string | null; status: JobStatus; trigger: "MANUAL" | "SCHEDULED";
  startedAt: string; finishedAt: string | null; durationMs: number | null; sent: number; failed: number; retryCount: number; errorDetails: string | null;
}
export interface Paged<T> { data: T[]; meta: { page: number; pageSize: number; total: number } }
export interface DashboardDto {
  stats: { totalClasses: number; activeWaitlists: number; waitingCustomers: number; availableSeats: number; smsSent: number; smsFailed: number };
  openClasses: ClassDto[];
  recentActivity: { at: string; text: string }[];
  failedNotifications: SmsDto[];
  jobOverview: { successRate: number | null; lastRunAt: string | null; recent: { id: string; status: JobStatus }[] };
}
