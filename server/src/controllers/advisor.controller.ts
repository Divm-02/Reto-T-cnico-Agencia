import { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../utils/httpError";
import { parseId } from "../utils/parseId";
import * as service from "../services/advisor.services";

export const rescheduleSchema = z.object({
  slotStart: z.iso.datetime(),
  note: z.string().max(300).optional(),
});
export const cancelSchema = z.object({ note: z.string().max(300).optional() });

const statusQuery = z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]).optional();

// La agencia viene SIEMPRE de la sesión
function agencyOf(req: Request) {
  const agencyId = req.user!.agencyId;
  if (!agencyId) throw new HttpError(403, "Tu usuario no tiene agencia asignada");
  return agencyId;
}

export async function list(req: Request, res: Response) {
  const status = statusQuery.safeParse(req.query.status || undefined);
  if (!status.success) throw new HttpError(400, "Estatus inválido");
  res.json(await service.listAgencyAppointments(agencyOf(req), status.data));
}

export async function history(req: Request, res: Response) {
  res.json(await service.getHistory(agencyOf(req), parseId(req.params.id)));
}

export async function confirm(req: Request, res: Response) {
  res.json(await service.confirmAppointment(req.user!.id, agencyOf(req), parseId(req.params.id)));
}

export async function cancel(req: Request, res: Response) {
  res.json(await service.cancelAppointment(req.user!.id, agencyOf(req), parseId(req.params.id), req.body?.note));
}

export async function reschedule(req: Request, res: Response) {
  const { slotStart, note } = req.body;
  res.json(
    await service.rescheduleAppointment(req.user!.id, agencyOf(req), parseId(req.params.id), new Date(slotStart), note)
  );
}