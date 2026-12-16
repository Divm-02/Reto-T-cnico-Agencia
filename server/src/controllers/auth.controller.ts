import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { signToken } from "../utils/jwt";
import { HttpError } from "../utils/httpError";

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) throw new HttpError(401, "Credenciales incorrectas");
  if (!user.active) throw new HttpError(403, "Cuenta desactivada");

  res.json({
    token: signToken(user.id, user.role),
  user: { id: user.id, name: user.name, email: user.email, role: user.role, agencyId: user.agencyId },
  });
}

export async function register(req: Request, res: Response) {
  const { password, ...data } = req.body;
  const user = await prisma.user.create({
    data: { ...data, role: "CLIENT", passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({
    token: signToken(user.id, user.role),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, agencyId: null },
  });
}