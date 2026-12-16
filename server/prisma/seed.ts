import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const agencies = [
  { name: "Agencia Centro", city: "Tijuana", address: "Av. Revolución 1200", contactEmail: "centro@grupo.com",
    openTime: "09:00", closeTime: "18:00", slotMinutes: 60, capacityPerSlot: 3, workDays: [1, 2, 3, 4, 5] },
  { name: "Agencia Río", city: "Tijuana", address: "Blvd. Sánchez Taboada 500", contactEmail: "rio@grupo.com",
    openTime: "08:00", closeTime: "17:00", slotMinutes: 30, capacityPerSlot: 2, workDays: [1, 2, 3, 4, 5, 6] },
  { name: "Agencia Rosarito", city: "Rosarito", address: "Blvd. Benito Juárez 300", contactEmail: "rosarito@grupo.com",
    openTime: "10:00", closeTime: "16:00", slotMinutes: 60, capacityPerSlot: 1, workDays: [1, 2, 3, 4, 5, 6] },
];

const services = ["Cambio de aceite", "Afinación mayor", "Frenos", "Alineación y balanceo", "Diagnóstico general"];

async function user(email: string, name: string, role: "ADMIN" | "ADVISOR" | "CLIENT", agencyId?: number) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, role, agencyId, passwordHash: await bcrypt.hash("Password123", 10) },
  });
}

async function main() {
  const created = [];
  for (const a of agencies) {
    created.push((await prisma.agency.findFirst({ where: { name: a.name } })) ?? (await prisma.agency.create({ data: a })));
  }
  for (const name of services) {
    if (!(await prisma.service.findFirst({ where: { name } }))) await prisma.service.create({ data: { name } });
  }

  await user("admin@test.com", "Administrador", "ADMIN");
  await user("asesor1@test.com", "Asesor Centro", "ADVISOR", created[0].id);
  await user("asesor2@test.com", "Asesor Río", "ADVISOR", created[1].id);
  await user("asesor3@test.com", "Asesor Rosarito", "ADVISOR", created[2].id);
  const client = await user("cliente@test.com", "Cliente Demo", "CLIENT");

  if (!(await prisma.vehicle.findFirst({ where: { userId: client.id } }))) {
    await prisma.vehicle.create({
      data: { userId: client.id, brand: "Toyota", model: "Corolla", year: 2022, plates: "ABC-123-D", vin: "1HGCM82633A004352" },
    });
  }
  console.log("Seed listo");
}

main().finally(() => prisma.$disconnect());