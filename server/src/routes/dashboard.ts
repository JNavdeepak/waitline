import { Router } from "express";
import { toClassDto, toSmsDto } from "../dto";
import { ah, type Deps } from "./util";

export function dashboardRouter({ db }: Deps) {
  const r = Router();

  r.get("/", ah(async (_req, res) => {
    const [classes, waitingByClass, delivered, failedCount, failedRows, recentSms, jobs] = await Promise.all([
      db.fitnessClass.findMany({ orderBy: { startsAt: "asc" } }),
      db.waitlistEntry.groupBy({ by: ["classId"], where: { status: "WAITING" }, _count: { _all: true } }),
      db.smsNotification.count({ where: { status: "DELIVERED" } }),
      db.smsNotification.count({ where: { status: "FAILED" } }),
      db.smsNotification.findMany({ where: { status: "FAILED" }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.smsNotification.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
      db.notificationJob.findMany({ orderBy: { startedAt: "desc" }, take: 24 }),
    ]);

    const waiting = new Map(waitingByClass.map((g) => [g.classId, g._count._all]));
    const dtos = classes.map((c) => toClassDto(c, waiting.get(c.id) ?? 0));
    const finished = jobs.filter((j) => j.status === "COMPLETED" || j.status === "FAILED");

    const activity = [
      ...recentSms.map((s) => ({ at: s.createdAt, text: `SMS to ${s.toPhone} ${s.status.toLowerCase()}` })),
      ...jobs.slice(0, 4).map((j) => ({ at: j.startedAt, text: `Job ${j.status.toLowerCase()}: ${j.sent} sent, ${j.failed} failed` })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 6);

    res.json({
      data: {
        stats: {
          totalClasses: classes.length,
          activeWaitlists: waiting.size,
          waitingCustomers: [...waiting.values()].reduce((a, b) => a + b, 0),
          availableSeats: dtos.reduce((a, c) => a + c.available, 0),
          smsSent: delivered,
          smsFailed: failedCount,
        },
        openClasses: dtos.filter((c) => c.status === "SEAT_OPEN"),
        recentActivity: activity,
        failedNotifications: failedRows.map(toSmsDto),
        jobOverview: {
          successRate: finished.length ? finished.filter((j) => j.status === "COMPLETED").length / finished.length : null,
          lastRunAt: jobs[0]?.startedAt ?? null,
          recent: jobs.map((j) => ({ id: j.id, status: j.status })).reverse(),
        },
      },
    });
  }));

  return r;
}
