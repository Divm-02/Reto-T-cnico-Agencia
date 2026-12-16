import { Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { verifyToken } from "../utils/jwt";
import { HttpError } from "../utils/httpError";

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Token requerido");

  let payload;
  try {
    payload = verifyToken(header.slice(7));
  } catch {
    throw new HttpError(401, "Token inválido o expirado");
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.active) throw new HttpError(401, "Usuario no válido");

  req.user = { id: user.id, role: user.role, agencyId: user.agencyId };
  next();
}

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new HttpError(403, "No tienes permiso para esto");
    }
    next();
  };