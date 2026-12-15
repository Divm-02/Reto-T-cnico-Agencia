export type Role = "CLIENT" | "AGENCY" | "ADMIN";
export type Transmission = "MANUAL" | "AUTOMATIC";

export const ROLE_LABEL: Record<Role, string> = {
  CLIENT: "Cliente",
  AGENCY: "Agencia",
  ADMIN: "Admin",
};

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface Agency {
  id: number;
  userId: number;
  name: string;
  phone: string | null;
  contactEmail: string;
  address: string;
  city: string;
  createdAt: string;
  _count: { cars: number };
}

export interface Car {
  id: number;
  agencyId: number;
  brand: string;
  model: string;
  year: number;
  price: string; // Prisma serializa Decimal como texto
  versions: string[];
  engine: string;
  transmission: Transmission;
  power: number;
  torque: number;
  description: string | null;
  agency: { id: number; name: string; city: string };
}