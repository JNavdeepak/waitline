import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { toSmsDto, toWaitlistDto } from "../dto";
import { conflict, notFound } from "../lib/errors";
import { addWaitlistSchema, listWaitlistQuery } from "../lib/schemas";
import { ah, type Deps } from "./util";

const include = { customer: true, class: true } as const;

export function waitlistRouter({ db }: Deps) {
  const r = Router();

  r.get("/", ah(async (req, res) => {
    const q = listWaitlistQuery.parse(req.query);
    const where: Prisma.WaitlistEntryWhereInput = {
      classId: q.classId,
      status: q.status,
      ...(q.q && { OR: [{ customer: { name: { contains: q.q, mode: "insensitive" } } }, { customer: { phone: { contains: q.q } } }] }),
    };
    const [total, rows] = await Promise.all([
      db.waitlistEntry.count({ where }),
      db.waitlistEntry.findMany({
        where, include,
        orderBy: [{ class: { startsAt: "asc" } }, { position: "asc" }],
        skip: (q.page - 1) * q.pageSize, take: q.pageSize,
      }),
    ]);
    res.json({ data: rows.map(toWaitlistDto), meta: { page: q.page, pageSize: q.pageSize, total } });
  }));

  r.post("/", ah(async (req, res) => {
    const body = addWaitlistSchema.parse(req.body);
    const entry = await db.$transaction(async (tx) => {
      const cls = await tx.fitnessClass.findUnique({ where: { id: body.classId } });
      if (!cls) throw notFound("Class");
      if (cls.cancelled) throw conflict("CLASS_CANCELLED", "This class has been cancelled");

      const customer = await tx.customer.upsert({
        where: { phone: body.phone }, update: { name: body.name }, create: { name: body.name, phone: body.phone },
      });
      const existing = await tx.waitlistEntry.findUnique({ where: { classId_customerId: { classId: cls.id, customerId: customer.id } } });
      if (existing && existing.status !== "REMOVED") throw conflict("ALREADY_ON_WAITLIST", "This customer is already on the waitlist for that class");

      const last = await tx.waitlistEntry.aggregate({ where: { classId: cls.id }, _max: { position: true } });
      const position = (last._max.position ?? 0) + 1;
      return existing
        ? tx.waitlistEntry.update({ where: { id: existing.id }, data: { status: "WAITING", position, joinedAt: new Date(), notifiedAt: null }, include })
        : tx.waitlistEntry.create({ data: { classId: cls.id, customerId: customer.id, position }, include });
    });
    res.status(201).json({ data: toWaitlistDto(entry) });
  }));

  r.get("/:id", ah(async (req, res) => {
    const entry = await db.waitlistEntry.findUnique({
      where: { id: String(req.params.id) },
      include: { ...include, notifications: { orderBy: { createdAt: "desc" } } },
    });
    if (!entry) throw notFound("Waitlist entry");
    res.json({ data: { ...toWaitlistDto(entry), notifications: entry.notifications.map(toSmsDto) } });
  }));

  r.delete("/:id", ah(async (req, res) => {
    const entry = await db.waitlistEntry.findUnique({ where: { id: String(req.params.id) } });
    if (!entry || entry.status === "REMOVED") throw notFound("Waitlist entry");
    await db.$transaction([
      db.waitlistEntry.update({ where: { id: entry.id }, data: { status: "REMOVED" } }),
      db.waitlistEntry.updateMany({
        where: { classId: entry.classId, position: { gt: entry.position }, status: { in: ["WAITING", "NOTIFIED"] } },
        data: { position: { decrement: 1 } },
      }),
    ]);
    res.status(204).end();
  }));

  return r;
}
