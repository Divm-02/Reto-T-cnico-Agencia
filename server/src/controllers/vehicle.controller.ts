import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";

export const createVehicleSchema = z
  .object({
    brand: z.string().trim().min(1),
    model: z.string().trim().min(1),
    year: z.number().int().min(1950).max(new Date().getFullYear() + 1),
    vin: z.string().trim().toUpperCase().length(17, "El VIN tiene 17 caracteres").optional(),
    plates: z.string().trim().toUpperCase().min(5).optional(),
  })
  .refine((v) => v.vin || v.plates, { message: "Indica VIN o placas", path: ["vin"] });

export async function listMyVehicles(req: Request, res: Response) {
  res.json(await prisma.vehicle.findMany({ where: { userId: req.user!.id }, orderBy: { id: "asc" } }));
}

export async function createVehicle(req: Request, res: Response) {
  const vehicle = await prisma.vehicle.create({ data: { ...req.body, userId: req.user!.id } });
  res.status(201).json(vehicle);
}