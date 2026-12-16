import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { appointmentInclude, createAppointment } from "../services/appointment.service";

export const createAppointmentSchema = z.object({
  agencyId: z.number().int().positive(),
  vehicleId: z.number().int().positive(),
  serviceId: z.number().int().positive(),
  slotStart: z.iso.datetime(), // ISO en UTC, tal como lo entrega /availability
  notes: z.string().max(500).optional(),
});

export async function create(req: Request, res: Response) {
  const appointment = await createAppointment(req.user!.id, {
    ...req.body,
    slotStart: new Date(req.body.slotStart),
  });
  res.status(201).json(appointment);
}

export async function listMine(req: Request, res: Response) {
  res.json(
    await prisma.appointment.findMany({
      where: { userId: req.user!.id },
      include: appointmentInclude,
      orderBy: { slotStart: "desc" },
    })
  );
}