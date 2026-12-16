import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { ACTIVE_STATUSES, isBookableSlot } from "../lib/slots";
import { HttpError } from "../utils/httpError";

export const appointmentInclude = {
  agency: { select: { id: true, name: true, city: true, timezone: true } },
  service: { select: { id: true, name: true } },
  vehicle: { select: { id: true, brand: true, model: true, year: true, vin: true, plates: true } },
} as const;

export async function lockSlot(tx: Prisma.TransactionClient, agencyId: number, slotStart: Date) {
  const slotKey = Math.floor(slotStart.getTime() / 60_000); // minutos desde 1970, cabe en int4
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${agencyId}::int, ${slotKey}::int)`;
}

export async function countTaken(tx: Prisma.TransactionClient, agencyId: number, slotStart: Date) {
  return tx.appointment.count({ where: { agencyId, slotStart, status: { in: ACTIVE_STATUSES } } });
}

export function reminderTime(slotStart: Date) {
  const lead = Number(process.env.REMINDER_LEAD_MINUTES ?? 1440);
  const sendAt = new Date(slotStart.getTime() - lead * 60_000);
  return sendAt > new Date() ? sendAt : new Date(); // si ya pasó, se envía de inmediato
}

interface CreateInput {
  agencyId: number;
  vehicleId: number;
  serviceId: number;
  slotStart: Date;
  notes?: string;
}

export async function createAppointment(userId: number, input: CreateInput) {
  const { agencyId, vehicleId, serviceId, slotStart, notes } = input;

  const [agency, vehicle, service] = await Promise.all([
    prisma.agency.findUnique({ where: { id: agencyId } }),
    prisma.vehicle.findUnique({ where: { id: vehicleId } }),
    prisma.service.findUnique({ where: { id: serviceId } }),
  ]);
  if (!agency) throw new HttpError(404, "Agencia no encontrada");
  if (!vehicle || vehicle.userId !== userId) throw new HttpError(404, "Vehículo no encontrado");
  if (!service) throw new HttpError(404, "Servicio no encontrado");
  if (slotStart <= new Date() || !isBookableSlot(agency, slotStart)) {
    throw new HttpError(400, "Ese horario no es válido para la agencia");
  }

  return prisma.$transaction(
    async (tx) => {
      await lockSlot(tx, agencyId, slotStart);

      if ((await countTaken(tx, agencyId, slotStart)) >= agency.capacityPerSlot) {
        throw new HttpError(409, "Esa franja ya está llena");
      }

      const appointment = await tx.appointment.create({
        data: { userId, agencyId, vehicleId, serviceId, slotStart, notes },
        include: appointmentInclude,
      });
      await tx.appointmentHistory.create({
        data: { appointmentId: appointment.id, actorId: userId, action: "CREATED", toStatus: "PENDING", toSlot: slotStart },
      });
      await tx.reminder.create({
        data: { appointmentId: appointment.id, sendAt: reminderTime(slotStart) },
      });
      return appointment;
    },
    { maxWait: 10_000, timeout: 15_000 }
  );
}