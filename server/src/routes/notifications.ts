import { Router } from "express";
import { PrismaJobStore } from "../engine/prismaStore";
import { retryNotification, runNotificationJob } from "../engine/notificationEngine";
import { toJobDto, toSmsDto } from "../dto";
import { listSmsQuery, runJobSchema } from "../lib/schemas";
import { notFound } from "../lib/errors";
import { ah, type Deps } from "./util";

export function notificationsRouter(deps: Deps) {
  const { db } = deps;
  const engine = { store: new PrismaJobStore(db), provider: deps.provider };
  const r = Router();

  r.get("/", ah(async (req, res) => {
    const q = listSmsQuery.parse(req.query);
    const where = { status: q.status };
    const [total, rows] = await Promise.all([
      db.smsNotification.count({ where }),
      db.smsNotification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    ]);
    res.json({ data: rows.map(toSmsDto), meta: { page: q.page, pageSize: q.pageSize, total } });
  }));

  r.post("/:id/retry", ah(async (req, res) => {
    const { id } = await retryNotification(engine, String(req.params.id));
    res.json({ data: toSmsDto(await db.smsNotification.findUniqueOrThrow({ where: { id } })) });
  }));

  return r;
}

export function jobsRouter(deps: Deps) {
  const { db } = deps;
  const engine = { store: new PrismaJobStore(db), provider: deps.provider };
  const r = Router();

  r.get("/", ah(async (_req, res) => {
    const rows = await db.notificationJob.findMany({ orderBy: { startedAt: "desc" }, take: 50, include: { class: { select: { name: true } } } });
    res.json({ data: rows.map(toJobDto) });
  }));

  r.post("/run", ah(async (req, res) => {
    const { classId } = runJobSchema.parse(req.body ?? {});
    if (classId && !(await db.fitnessClass.findUnique({ where: { id: classId }, select: { id: true } }))) throw notFound("Class");
    const job = await runNotificationJob(engine, {
      trigger: "MANUAL", classId, maxAttempts: deps.smsMaxAttempts, backoffMs: 250, timeZone: deps.studioTz,
    });
    const full = await db.notificationJob.findUniqueOrThrow({ where: { id: job.id }, include: { class: { select: { name: true } } } });
    res.status(201).json({ data: toJobDto(full) });
  }));

  return r;
}
