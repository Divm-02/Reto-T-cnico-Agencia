import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { DateTime } from "luxon";
import { app } from "../app";
import { prisma } from "../lib/prisma";
import { generateSlots } from "../lib/slots";
import { signToken } from "../utils/jwt";

const stamp = Date.now();
const CAPACITY = 2;
const CLIENTS = 10;

let agencyId: number;
let serviceId: number;
let slotStart: string;
const clients: { token: string; vehicleId: number }[] = [];

beforeAll(async () => {
  const agency = await prisma.agency.create({
    data: {
      name: `TEST ${stamp}`, contactEmail: "t@test.com", address: "x", city: "x",
      openTime: "09:00", closeTime: "12:00", slotMinutes: 60,
      capacityPerSlot: CAPACITY, workDays: [1, 2, 3, 4, 5, 6, 7],
    },
  });
  agencyId = agency.id;
  serviceId = (await prisma.service.create({ data: { name: `TEST ${stamp}` } })).id;

  const date = DateTime.now().setZone(agency.timezone).plus({ days: 7 }).toISODate()!;
  slotStart = generateSlots(agency, date)[1].toISOString();

  for (let i = 0; i < CLIENTS; i++) {
    const user = await prisma.user.create({
      // en beforeAll
    data: { name: `Cliente ${i}`, email: `overbooking-${stamp}-${i}@test.com`, passwordHash: "x" },
    });
    const vehicle = await prisma.vehicle.create({
      data: { userId: user.id, brand: "Test", model: "Car", year: 2020, plates: `TST-${stamp}-${i}` },
    });
    clients.push({ token: signToken(user.id, "CLIENT"), vehicleId: vehicle.id });
  }
});

afterAll(async () => {
  await prisma.appointment.deleteMany({ where: { agencyId } }); // historial y recordatorios se van en cascada
  await prisma.agency.delete({ where: { id: agencyId } });
  await prisma.service.delete({ where: { id: serviceId } });
  await prisma.user.deleteMany({ where: { email: { startsWith: `test-${stamp}-` } } });
  await prisma.$disconnect();
});

describe("no sobreventa", () => {
  it("con 10 peticiones simultáneas a una franja de capacidad 2, solo 2 tienen éxito", async () => {
    const responses = await Promise.all(
      clients.map((c) =>
        request(app)
          .post("/api/appointments")
          .set("Authorization", `Bearer ${c.token}`)
          .send({ agencyId, vehicleId: c.vehicleId, serviceId, slotStart })
      )
    );

    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(CAPACITY);
    expect(statuses.filter((s) => s === 409)).toHaveLength(CLIENTS - CAPACITY);

    const saved = await prisma.appointment.count({ where: { agencyId, slotStart: new Date(slotStart) } });
    expect(saved).toBe(CAPACITY);
  });
});