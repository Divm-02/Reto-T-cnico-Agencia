export type Role = "CLIENT" | "ADVISOR" | "ADMIN";
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
export interface AdvisorAppointment extends Appointment {
  user: { id: number; name: string; email: string; phone: string | null };
}

export type HistoryAction = "CREATED" | "CONFIRMED" | "RESCHEDULED" | "CANCELLED";

export const ROLE_LABEL: Record<Role, string> = {
  CLIENT: "Cliente",
  ADVISOR: "Asesor",
  ADMIN: "Admin",
};

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CANCELLED: "Cancelada",
  COMPLETED: "Completada",
};

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  agencyId: number | null;
  createdAt: string;
}

export interface Agency {
  id: number;
  name: string;
  city: string;
  address: string;
  timezone: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  capacityPerSlot: number;
}

export interface Service {
  id: number;
  name: string;
}

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  vin: string | null;
  plates: string | null;
}

export interface Appointment {
  id: number;
  slotStart: string;
  status: AppointmentStatus;
  notes: string | null;
  agency: { id: number; name: string; city: string; timezone: string };
  service: { id: number; name: string };
  vehicle: Vehicle;
}

export interface Availability {
  date: string;
  timezone: string;
  capacityPerSlot: number;
  slots: { start: string; booked: number; available: number }[];
}

export const ACTION_LABEL: Record<HistoryAction, string> = {
  CREATED: "Cita creada",
  CONFIRMED: "Confirmada",
  RESCHEDULED: "Reprogramada",
  CANCELLED: "Cancelada",
};

export interface HistoryEntry {
  id: number;
  action: HistoryAction;
  fromSlot: string | null;
  toSlot: string | null;
  note: string | null;
  createdAt: string;
  actor: { name: string; role: Role } | null;
}