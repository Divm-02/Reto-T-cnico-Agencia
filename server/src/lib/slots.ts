import { DateTime } from "luxon";
import type { Agency, AppointmentStatus } from "@prisma/client";

export const ACTIVE_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

type Schedule = Pick<Agency, "timezone" | "openTime" | "closeTime" | "slotMinutes" | "workDays">;

export function generateSlots(agency: Schedule, date: string): Date[] {
  const day = DateTime.fromISO(date, { zone: agency.timezone });
  if (!day.isValid || !agency.workDays.includes(day.weekday)) return [];

  const [oh, om] = agency.openTime.split(":").map(Number);
  const [ch, cm] = agency.closeTime.split(":").map(Number);
  const close = day.set({ hour: ch, minute: cm });

  const slots: Date[] = [];
  let cursor = day.set({ hour: oh, minute: om });
  while (cursor.plus({ minutes: agency.slotMinutes }) <= close) {
    slots.push(cursor.toJSDate());
    cursor = cursor.plus({ minutes: agency.slotMinutes });
  }
  return slots;
}

export function isBookableSlot(agency: Schedule, slotStart: Date): boolean {
  const date = DateTime.fromJSDate(slotStart, { zone: agency.timezone }).toISODate();
  if (!date) return false;
  return generateSlots(agency, date).some((s) => s.getTime() === slotStart.getTime());
}