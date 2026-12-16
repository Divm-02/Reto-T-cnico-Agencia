import { Request, Response } from "express";
import { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { HttpError } from "../utils/httpError";

const roleEnum = z.enum(["CLIENT", "ADVISOR", "ADMIN"]);

export const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8, "Mínimo 8 caracteres"),
  phone: z.string().optional(),
  role: roleEnum.default("CLIENT"),
  active: z.boolean().optional(),
  agencyId: z.number().int().positive().nullable().optional(),
});

export const updateUserSchema = createUserSchema.partial();

const publicUser = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
  createdAt: true,
  agencyId: true,
} as const;

function parseId(raw: unknown) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, "ID inválido");
  return id;
}

export async function listUsers(req: Request, res: Response) {
  const role = roleEnum.safeParse(req.query.role);
  const users = await prisma.user.findMany({
    where: role.success ? { role: role.data as Role } : undefined,
    select: publicUser,
    orderBy: { id: "asc" },
  });
  res.json(users);
}

export async function getUser(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: parseId(req.params.id) },
    select: publicUser,
  });
  if (!user) throw new HttpError(404, "Usuario no encontrado");
  res.json(user);
}

export async function createUser(req: Request, res: Response) {
  const { password, ...rest } = req.body;
  if (rest.role === "ADVISOR" && !rest.agencyId) throw new HttpError(400, "Un asesor necesita agencyId");
  if (rest.role !== "ADVISOR") rest.agencyId = undefined;

  const user = await prisma.user.create({
    data: { ...rest, passwordHash: await bcrypt.hash(password, 10) },
    select: publicUser,
  });
  res.status(201).json(user);
}

export async function updateUser(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const { password, ...rest } = req.body;

  if (rest.role && rest.role !== "ADVISOR") rest.agencyId = null;
  if (rest.role === "ADVISOR") {
    const agencyId = rest.agencyId ?? (await prisma.user.findUnique({ where: { id } }))?.agencyId;
    if (!agencyId) throw new HttpError(400, "Un asesor necesita agencyId");
  }

  if (id === req.user!.id && (rest.role && rest.role !== "ADMIN" || rest.active === false)) {
    throw new HttpError(400, "No puedes quitarte el rol de admin ni desactivarte");
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...rest,
      ...(password && { passwordHash: await bcrypt.hash(password, 10) }),
    },
    select: publicUser,
  });
  res.json(user);
}

export async function deleteUser(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, "No puedes desactivarte a ti mismo");

  await prisma.user.update({ where: { id }, data: { active: false } });
  res.status(204).send();
}