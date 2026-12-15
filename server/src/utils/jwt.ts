import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("Falta JWT_SECRET en el .env");

export const signToken = (userId: number, role: Role) =>
  jwt.sign({ sub: userId, role }, secret, { expiresIn: "7d" });

export const verifyToken = (token: string) =>
  jwt.verify(token, secret) as unknown as { sub: number; role: Role };