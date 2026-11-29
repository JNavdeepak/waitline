import { Router } from "express";
import { toClassDto } from "../dto";
import { notFound } from "../lib/errors";
import { ah, type Deps } from "./util";

export function classesRouter({ db }: Deps) {
  const r = Router();

  r.get("/", ah(async (_req, res) => {
    const rows = await db.fitnessClass.findMany({
      orderBy: { startsAt: "asc" },
      include: { _count: { select: { waitlist: { where: { status: "WAITING" } } } } },
    });
    res.json({ data: rows.map((c) => toClassDto(c, c._count.waitlist)) });
  }));

  /** Demo helper: simulates a cancellation so a seat opens. Disabled in production. */
  r.post("/:id/release-seat", ah(async (req, res) => {
    if (process.env.NODE_ENV === "production") throw notFound("Route");
    const cls = await db.fitnessClass.findUnique({ where: { id: String(req.params.id) } });
    if (!cls) throw notFound("Class");
    const updated = await db.fitnessClass.update({ where: { id: cls.id }, data: { booked: Math.max(0, cls.booked - 1) } });
    const waiting = await db.waitlistEntry.count({ where: { classId: cls.id, status: "WAITING" } });
    res.json({ data: toClassDto(updated, waiting) });
  }));

  return r;
}
