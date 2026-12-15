import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { HttpError } from "../utils/httpError";
import { parseId } from "../utils/parseId";

export const createAgencySchema = z.object({
  userId: z.number().int().positive(),
  name: z.string().min(2),
  phone: z.string().optional(),
  contactEmail: z.email(),
  address: z.string().min(3),
  city: z.string().min(2),
});

export const updateAgencySchema = createAgencySchema.partial();

const agencySelect = {
  id: true,
  userId: true,
  name: true,
  phone: true,
  contactEmail: true,
  address: true,
  city: true,
  createdAt: true,
  _count: { select: { cars: true } },
} as const;

// El usuario debe existir, estar activo, tener rol AGENCY y no tener ya otra agencia
async function assertUserCanOwnAgency(userId: number, agencyId?: number) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) throw new HttpError(404, "Usuario no encontrado");
  if (user.role !== "AGENCY") throw new HttpError(400, "El usuario debe tener rol AGENCY");

  const existing = await prisma.agency.findUnique({ where: { userId } });
  if (existing && existing.id !== agencyId) {
    throw new HttpError(409, "Ese usuario ya tiene una agencia");
  }
}

export async function listAgencies(req: Request, res: Response) {
  const city = typeof req.query.city === "string" ? req.query.city : undefined;
  const agencies = await prisma.agency.findMany({
    where: city ? { city: { contains: city, mode: "insensitive" } } : undefined,
    select: agencySelect,
    orderBy: { id: "asc" },
  });
  res.json(agencies);
}

export async function getAgency(req: Request, res: Response) {
  const agency = await prisma.agency.findUnique({
    where: { id: parseId(req.params.id) },
    select: agencySelect,
  });
  if (!agency) throw new HttpError(404, "Agencia no encontrada");
  res.json(agency);
}

// La agencia del usuario que hizo login
export async function getMyAgency(req: Request, res: Response) {
  const agency = await prisma.agency.findUnique({
    where: { userId: req.user!.id },
    select: agencySelect,
  });
  if (!agency) throw new HttpError(404, "Tu usuario aún no tiene agencia");
  res.json(agency);
}

export async function createAgency(req: Request, res: Response) {
  await assertUserCanOwnAgency(req.body.userId);
  const agency = await prisma.agency.create({ data: req.body, select: agencySelect });
  res.status(201).json(agency);
}

export async function updateAgency(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const isAdmin = req.user!.role === "ADMIN";

  if (!isAdmin) {
    const agency = await prisma.agency.findUnique({ where: { id } });
    if (!agency) throw new HttpError(404, "Agencia no encontrada");
    if (agency.userId !== req.user!.id) throw new HttpError(403, "Esta agencia no es tuya");
    if (req.body.userId !== undefined) throw new HttpError(403, "Solo un admin puede cambiar el dueño");
  } else if (req.body.userId !== undefined) {
    await assertUserCanOwnAgency(req.body.userId, id);
  }

  const agency = await prisma.agency.update({
    where: { id },
    data: req.body,
    select: agencySelect,
  });
  res.json(agency);
}

// Borra la agencia y, en cascada, sus autos y reseñas.
// Si tiene reservaciones, la BD lo rechaza (409).
export async function deleteAgency(req: Request, res: Response) {
  await prisma.agency.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).send();
}