import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { ACTIVE_STATUSES, generateSlots } from "../lib/slots";
import { HttpError } from "../utils/httpError";
import { parseId } from "../utils/parseId";

const agencySelect = {
  id: true, name: true, phone: true, contactEmail: true, address: true, city: true,
  timezone: true, openTime: true, closeTime: true, slotMinutes: true, capacityPerSlot: true, workDays: true,
} as const;

export async function listAgencies(_req: Request, res: Response) {
  res.json(await prisma.agency.findMany({ select: agencySelect, orderBy: { id: "asc" } }));
}

export async function getAgency(req: Request, res: Response) {
  const agency = await prisma.agency.findUnique({ where: { id: parseId(req.params.id) }, select: agencySelect });
  if (!agency) throw new HttpError(404, "Agencia no encontrada");
  res.json(agency);
}

// Franjas de un día con su disponibilidad: GET /agencies/1/availability?date=2026-12-21
export async function getAvailability(req: Request, res: Response) {
  const agency = await prisma.agency.findUnique({ where: { id: parseId(req.params.id) } });
  if (!agency) throw new HttpError(404, "Agencia no encontrada");

  const date = String(req.query.date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "date debe tener formato YYYY-MM-DD");

  const slots = generateSlots(agency, date);
  const taken = slots.length
    ? await prisma.appointment.groupBy({
        by: ["slotStart"],
        where: { agencyId: agency.id, slotStart: { in: slots }, status: { in: ACTIVE_STATUSES } },
        _count: { _all: true },
      })
    : [];
  const booked = new Map(taken.map((t) => [t.slotStart.getTime(), t._count._all]));
  const now = new Date();

  res.json({
    date,
    timezone: agency.timezone,
    capacityPerSlot: agency.capacityPerSlot,
    slots: slots.map((s) => {
      const used = booked.get(s.getTime()) ?? 0;
      return { start: s.toISOString(), booked: used, available: s > now ? Math.max(agency.capacityPerSlot - used, 0) : 0 };
    }),
  });
}