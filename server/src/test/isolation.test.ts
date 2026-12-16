import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { DateTime } from "luxon";
import { app } from "../app";
import { prisma } from "../lib/prisma";
import { generateSlots } from "../lib/slots";
import { signToken } from "../utils/jwt";

const stamp = Date.now();
const prefix = `isolation-${stamp}-`; // prefijo propio de este archivo

let agencyA: number, agencyB: number, serviceId: number;
let clientAuth: string, advisorA: string, advisorB: string;
let slots: string[];
let apt1: number, apt2: number;

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function makeAgency(name: string) {
  return prisma.agency.create({
    data: {
      name: `TEST ${name} ${stamp}`, contactEmail: "t@test.com", address: "x", city: "x",
      openTime: "09:00", closeTime: "12:00", slotMinutes: 60, capacityPerSlot: 1,
      workDays: [1, 2, 3, 4, 5, 6, 7],
    },
  });
}

beforeAll(async () => {
  const a = await makeAgency("A");
  const b = await makeAgency("B");
  agencyA = a.id;
  agencyB = b.id;
  serviceId = (await prisma.service.create({ data: { name: `TEST ${prefix}` } })).id;

  const date = DateTime.now().setZone(a.timezone).plus({ days: 8 }).toISODate()!;
  slots = generateSlots(a, date).map((s) => s.toISOString()); // 3 franjas: 9, 10 y 11

  const mk = (key: string, role: "CLIENT" | "ADVISOR", agencyId?: number) =>
    prisma.user.create({
      data: { name: key, email: `${prefix}${key}@test.com`, passwordHash: "x", role, agencyId },
    });
  const client = await mk("client", "CLIENT");
  const advA = await mk("advA", "ADVISOR", agencyA);
  const advB = await mk("advB", "ADVISOR", agencyB);
  clientAuth = signToken(client.id, "CLIENT");
  advisorA = signToken(advA.id, "ADVISOR");
  advisorB = signToken(advB.id, "ADVISOR");

  const vehicle = await prisma.vehicle.create({
    data: { userId: client.id, brand: "T", model: "T", year: 2020, plates: `TST-${stamp}` },
  });
  const book = async (slotStart: string) => {
    const res = await request(app).post("/api/appointments").set(auth(clientAuth))
      .send({ agencyId: agencyA, vehicleId: vehicle.id, serviceId, slotStart });
    expect(res.status).toBe(201);
    return res.body.id as number;
  };
  apt1 = await book(slots[0]);
  apt2 = await book(slots[1]);
});

afterAll(async () => {
  // Orden importa: citas -> usuarios -> agencias -> servicio
  await prisma.appointment.deleteMany({ where: { agencyId: { in: [agencyA, agencyB] } } });
  await prisma.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await prisma.agency.deleteMany({ where: { id: { in: [agencyA, agencyB] } } });
  await prisma.service.delete({ where: { id: serviceId } });
  await prisma.$disconnect();
});

describe("aislamiento entre agencias", () => {
  it("el asesor de otra agencia no ve la cita en su listado", async () => {
    const res = await request(app).get("/api/advisor/appointments").set(auth(advisorB));
    expect(res.status).toBe(200);
    expect(res.body.map((a: { id: number }) => a.id)).not.toContain(apt1);
  });

  it("el asesor de otra agencia recibe 404 al consultar, confirmar, reprogramar o cancelar", async () => {
    const h = auth(advisorB);
    const responses = await Promise.all([
      request(app).get(`/api/advisor/appointments/${apt1}/history`).set(h),
      request(app).post(`/api/advisor/appointments/${apt1}/confirm`).set(h),
      request(app).post(`/api/advisor/appointments/${apt1}/reschedule`).set(h).send({ slotStart: slots[2] }),
      request(app).post(`/api/advisor/appointments/${apt1}/cancel`).set(h).send({}),
    ]);
    responses.forEach((r) => expect(r.status).toBe(404));

    // y la cita quedó intacta
    const row = await prisma.appointment.findUniqueOrThrow({ where: { id: apt1 } });
    expect(row.status).toBe("PENDING");
    expect(row.slotStart.toISOString()).toBe(slots[0]);
  });

  it("un cliente no puede usar los endpoints del asesor", async () => {
    const res = await request(app).get("/api/advisor/appointments").set(auth(clientAuth));
    expect(res.status).toBe(403);
  });
});

describe("operaciones del asesor de la agencia correcta", () => {
  it("ve su cita y la confirma, y queda en el historial", async () => {
    const list = await request(app).get("/api/advisor/appointments").set(auth(advisorA));
    expect(list.body.map((a: { id: number }) => a.id)).toContain(apt1);

    const res = await request(app).post(`/api/advisor/appointments/${apt1}/confirm`).set(auth(advisorA));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("CONFIRMED");

    const hist = await request(app).get(`/api/advisor/appointments/${apt1}/history`).set(auth(advisorA));
    expect(hist.body.map((h: { action: string }) => h.action)).toEqual(["CREATED", "CONFIRMED"]);
  });

  it("no deja reprogramar a una franja llena, pero sí a una libre", async () => {
    const full = await request(app).post(`/api/advisor/appointments/${apt1}/reschedule`)
      .set(auth(advisorA)).send({ slotStart: slots[1] }); // ocupada por apt2 (capacidad 1)
    expect(full.status).toBe(409);

    const ok = await request(app).post(`/api/advisor/appointments/${apt1}/reschedule`)
      .set(auth(advisorA)).send({ slotStart: slots[2] });
    expect(ok.status).toBe(200);
    expect(new Date(ok.body.slotStart).toISOString()).toBe(slots[2]);
  });

  it("cancelar libera la franja y no se puede cancelar dos veces", async () => {
    const first = await request(app).post(`/api/advisor/appointments/${apt2}/cancel`)
      .set(auth(advisorA)).send({ note: "Cliente avisó" });
    expect(first.status).toBe(200);
    expect(first.body.status).toBe("CANCELLED");

    const again = await request(app).post(`/api/advisor/appointments/${apt2}/cancel`).set(auth(advisorA)).send({});
    expect(again.status).toBe(409);

    const taken = await prisma.appointment.count({
      where: { agencyId: agencyA, slotStart: new Date(slots[1]), status: { in: ["PENDING", "CONFIRMED"] } },
    });
    expect(taken).toBe(0);
  });
});