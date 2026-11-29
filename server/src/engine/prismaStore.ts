import type { PrismaClient } from "@prisma/client";
import type { JobStore } from "./types";

export class PrismaJobStore implements JobStore {
  constructor(private db: PrismaClient) {}

  createJob(d: { trigger: "MANUAL" | "SCHEDULED"; classId?: string }) {
    return this.db.notificationJob.create({
      data: { trigger: d.trigger, classId: d.classId ?? null, status: "RUNNING", startedAt: new Date() },
    });
  }

  finishJob(id: string, d: Parameters<JobStore["finishJob"]>[1]) {
    return this.db.notificationJob.update({ where: { id }, data: { ...d, finishedAt: new Date() } });
  }

  async findClassesWithOpenSeats(classId?: string) {
    const rows = await this.db.fitnessClass.findMany({
      where: { id: classId, cancelled: false, startsAt: { gt: new Date() } },
      orderBy: { startsAt: "asc" },
      include: { _count: { select: { waitlist: { where: { status: "NOTIFIED" } } } } },
    });
    return rows
      .map((c) => ({ id: c.id, name: c.name, startsAt: c.startsAt, openSeats: c.capacity - c.booked - c._count.waitlist }))
      .filter((c) => c.openSeats > 0);
  }

  async findWaitingEntries(classId: string, limit: number) {
    const rows = await this.db.waitlistEntry.findMany({
      where: { classId, status: "WAITING", customer: { smsOptIn: true } },
      orderBy: { position: "asc" },
      take: limit,
      include: { customer: true },
    });
    return rows.map((r) => ({ id: r.id, classId: r.classId, customerName: r.customer.name, customerPhone: r.customer.phone }));
  }

  createSms(d: { jobId: string | null; entryId: string; toPhone: string; body: string }) {
    return this.db.smsNotification.create({ data: d });
  }

  updateSms(id: string, patch: Parameters<JobStore["updateSms"]>[1]) {
    return this.db.smsNotification.update({ where: { id }, data: patch });
  }

  getSms(id: string) {
    return this.db.smsNotification.findUnique({ where: { id } });
  }

  async markEntryNotified(entryId: string) {
    await this.db.waitlistEntry.update({ where: { id: entryId }, data: { status: "NOTIFIED", notifiedAt: new Date() } });
  }
}
