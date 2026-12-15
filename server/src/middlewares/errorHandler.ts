import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { HttpError } from "../utils/httpError";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return res.status(409).json({ error: "Ese valor ya existe (por ejemplo, el email)" });
    if (err.code === "P2025") return res.status(404).json({ error: "No encontrado" });
        if (err.code === "P2003") return res.status(409).json({ error: "No se puede completar: hay datos relacionados (por ejemplo, reservaciones)" });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
}