import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { HttpError } from "../utils/httpError";
import { parseId } from "../utils/parseId";

const transmissionEnum = z.enum(["MANUAL", "AUTOMATIC"]);

const carFields = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(new Date().getFullYear() + 1),
  price: z.number().positive(),
  versions: z.array(z.string().min(1)).optional(),
  engine: z.string().min(1),
  transmission: transmissionEnum,
  power: z.number().int().positive(), // hp
  torque: z.number().int().positive(), // Nm
  description: z.string().optional(),
});

// agencyId solo lo usa el admin; una agencia siempre usa la suya
export const createCarSchema = carFields.extend({
  agencyId: z.number().int().positive().optional(),
});
export const updateCarSchema = carFields.partial().extend({
  agencyId: z.number().int().positive().optional(),
});

const listQuery = z.object({
  agencyId: z.coerce.number().int().positive().optional(),
  brand: z.string().optional(),
  transmission: transmissionEnum.optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});

const carInclude = {
  agency: { select: { id: true, name: true, city: true } },
} as const;

async function assertAgencyExists(agencyId: number) {
  const agency = await prisma.agency.findUnique({ where: { id: agencyId } });
  if (!agency) throw new HttpError(404, "Agencia no encontrada");
}

// ¿A qué agencia pertenece el auto nuevo?
async function resolveAgencyId(user: NonNullable<Request["user"]>, bodyAgencyId?: number) {
  if (user.role === "ADMIN") {
    if (!bodyAgencyId) throw new HttpError(400, "agencyId es requerido para un admin");
    await assertAgencyExists(bodyAgencyId);
    return bodyAgencyId;
  }
  const agency = await prisma.agency.findUnique({ where: { userId: user.id } });
  if (!agency) throw new HttpError(403, "Tu usuario aún no tiene agencia");
  return agency.id;
}

// Devuelve el auto solo si existe y el usuario puede manejarlo
async function getManageableCar(carId: number, user: NonNullable<Request["user"]>) {
  const car = await prisma.car.findUnique({
    where: { id: carId },
    include: { agency: { select: { userId: true } } },
  });
  if (!car) throw new HttpError(404, "Auto no encontrado");
  if (user.role !== "ADMIN" && car.agency.userId !== user.id) {
    throw new HttpError(403, "Este auto no pertenece a tu agencia");
  }
  return car;
}

export async function listCars(req: Request, res: Response) {
  const q = listQuery.safeParse(req.query);
  if (!q.success) throw new HttpError(400, "Filtros inválidos");
  const { agencyId, brand, transmission, minPrice, maxPrice } = q.data;

  const cars = await prisma.car.findMany({
    where: {
      agencyId,
      transmission,
      brand: brand ? { contains: brand, mode: "insensitive" } : undefined,
      price: minPrice !== undefined || maxPrice !== undefined
        ? { gte: minPrice, lte: maxPrice }
        : undefined,
    },
    include: carInclude,
    orderBy: { id: "desc" },
  });
  res.json(cars);
}

export async function getCar(req: Request, res: Response) {
  const car = await prisma.car.findUnique({
    where: { id: parseId(req.params.id) },
    include: carInclude,
  });
  if (!car) throw new HttpError(404, "Auto no encontrado");
  res.json(car);
}

export async function createCar(req: Request, res: Response) {
  const { agencyId: bodyAgencyId, ...data } = req.body;
  const agencyId = await resolveAgencyId(req.user!, bodyAgencyId);

  const car = await prisma.car.create({
    data: { ...data, agencyId },
    include: carInclude,
  });
  res.status(201).json(car);
}

export async function updateCar(req: Request, res: Response) {
  const id = parseId(req.params.id);
  await getManageableCar(id, req.user!);

  if (req.body.agencyId !== undefined) {
    if (req.user!.role !== "ADMIN") throw new HttpError(403, "Solo un admin puede mover un auto a otra agencia");
    await assertAgencyExists(req.body.agencyId);
  }

  const car = await prisma.car.update({
    where: { id },
    data: req.body,
    include: carInclude,
  });
  res.json(car);
}

// Borrado real. Si el auto tiene reservaciones, la BD lo rechaza (409).
export async function deleteCar(req: Request, res: Response) {
  const id = parseId(req.params.id);
  await getManageableCar(id, req.user!);
  await prisma.car.delete({ where: { id } });
  res.status(204).send();
}