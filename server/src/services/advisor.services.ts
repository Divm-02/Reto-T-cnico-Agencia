import { AppointmentStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { ACTIVE_STATUSES, isBookableSlot } from "../lib/slots";
import { HttpError } from "../utils/httpError";
import { countTaken, lockSlot, reminderTime } from "./appointment.service";

const advisorInclude = {
  agency: { select: { id: true, name: true, city: true, timezone: true } },
  service: { select: { id: true, name: true } },
  vehicle: { select: { id: true, brand: true, model: true, year: true, vin: true, plates: true } },
  user: { select: { id: true, name: true, email: true, phone: true } },
} as const;

// Única puerta de entrada a una cita: siempre filtrada por la agencia del asesor
async function findScoped(tx: Prisma.TransactionClient, id: number, agencyId: number) {
  const appointment = await tx.appointment.findFirst({ where: { id, agencyId } });
  if (!appointment) throw new HttpError(404, "Cita no encontrada");
  return appointment;
}

export async function listAgencyAppointments(agencyId: number, status?: AppointmentStatus) {
  return prisma.appointment.findMany({
    where: { agencyId, status },
    include: advisorInclude,
    orderBy: { slotStart: "asc" },
  });
}

export async function getHistory(agencyId: number, id: number) {
  await findScoped(prisma, id, agencyId);
  const entries = await prisma.appointmentHistory.findMany({
    where: { appointmentId: id },
    orderBy: { id: "asc" },
  });
  const actorIds = [...new Set(entries.map((e) => e.actorId).filter((x): x is number => x !== null))];
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true, role: true },
  });
  const byId = new Map(actors.map((a) => [a.id, a]));
  return entries.map((e) => ({ ...e, actor: e.actorId ? byId.get(e.actorId) ?? null : null }));
}

export async function confirmAppointment(actorId: number, agencyId: number, id: number) {
  return prisma.$transaction(async (tx) => {
    await findScoped(tx, id, agencyId);
    const { count } = await tx.appointment.updateMany({
      where: { id, agencyId, status: "PENDING" },
      data: { status: "CONFIRMED" },
    });
    if (count === 0) throw new HttpError(409, "Solo se pueden confirmar citas pendientes");

    await tx.appointmentHistory.create({
      data: { appointmentId: id, actorId, action: "CONFIRMED", fromStatus: "PENDING", toStatus: "CONFIRMED" },
    });
    return tx.appointment.findUniqueOrThrow({ where: { id }, include: advisorInclude });
  });
}

export async function cancelAppointment(actorId: number, agencyId: number, id: number, note?: string) {
  return prisma.$transaction(async (tx) => {
    const current = await findScoped(tx, id, agencyId);
    const { count } = await tx.appointment.updateMany({
      where: { id, agencyId, status: { in: ACTIVE_STATUSES } },
      data: { status: "CANCELLED" },
    });
    if (count === 0) throw new HttpError(409, "Esa cita ya no se puede cancelar");

    await tx.reminder.updateMany({ where: { appointmentId: id, status: "PENDING" }, data: { status: "CANCELLED" } });
    await tx.appointmentHistory.create({
      data: {
        appointmentId: id, actorId, action: "CANCELLED",
        fromStatus: current.status, toStatus: "CANCELLED", fromSlot: current.slotStart, note,
      },
    });
    return tx.appointment.findUniqueOrThrow({ where: { id }, include: advisorInclude });
  });
}

export async function rescheduleAppointment(actorId: number, agencyId: number, id: number, slotStart: Date, note?: string) {
  const agency = await prisma.agency.findUniqueOrThrow({ where: { id: agencyId } });
  if (slotStart <= new Date() || !isBookableSlot(agency, slotStart)) {
    throw new HttpError(400, "Ese horario no es válido para la agencia");
  }

  return prisma.$transaction(
    async (tx) => {
      // Se bloquea la franja DESTINO, igual que al agendar
      await lockSlot(tx, agencyId, slotStart);

      const current = await findScoped(tx, id, agencyId);
      if (!ACTIVE_STATUSES.includes(current.status)) throw new HttpError(409, "Esa cita ya no se puede reprogramar");
      if (current.slotStart.getTime() === slotStart.getTime()) throw new HttpError(400, "La cita ya está en esa franja");
      if ((await countTaken(tx, agencyId, slotStart)) >= agency.capacityPerSlot) {
        throw new HttpError(409, "Esa franja ya está llena");
      }

      // Si alguien la canceló entre la lectura y este punto, count = 0 y se hace rollback
      const { count } = await tx.appointment.updateMany({
        where: { id, agencyId, status: { in: ACTIVE_STATUSES } },
        data: { slotStart },
      });
      if (count === 0) throw new HttpError(409, "Esa cita ya no se puede reprogramar");

      // El recordatorio viejo se cancela y se crea uno nuevo para la nueva hora
      await tx.reminder.updateMany({ where: { appointmentId: id, status: "PENDING" }, data: { status: "CANCELLED" } });
      await tx.reminder.create({ data: { appointmentId: id, sendAt: reminderTime(slotStart) } });

      await tx.appointmentHistory.create({
        data: {
          appointmentId: id, actorId, action: "RESCHEDULED",
          fromStatus: current.status, toStatus: current.status,
          fromSlot: current.slotStart, toSlot: slotStart, note,
        },
      });
      return tx.appointment.findUniqueOrThrow({ where: { id }, include: advisorInclude });
    },
    { maxWait: 10_000, timeout: 15_000 }
  );
}