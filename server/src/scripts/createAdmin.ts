import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password) {
    console.log('Uso: npm run create-admin -- correo@ejemplo.com "Tu Nombre" tuPassword123');
    process.exit(1);
  }
  const user = await prisma.user.create({
    data: { email, name, passwordHash: await bcrypt.hash(password, 10), role: "ADMIN" },
  });
  console.log(`Admin creado con id ${user.id}`);
}

main().finally(() => prisma.$disconnect());