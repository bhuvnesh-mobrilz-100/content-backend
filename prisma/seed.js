import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("password123", 10);

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@test.com" },
      update: {},
      create: { name: "Admin", email: "admin@test.com", password, role: "ADMIN", active: true },
    }),
    prisma.user.upsert({
      where: { email: "reviewer@test.com" },
      update: {},
      create: { name: "Reviewer", email: "reviewer@test.com", password, role: "REVIEWER", active: true },
    }),
    prisma.user.upsert({
      where: { email: "verifier@test.com" },
      update: {},
      create: { name: "Verifier", email: "verifier@test.com", password, role: "VERIFIER", active: true },
    }),
    prisma.user.upsert({
      where: { email: "user@test.com" },
      update: {},
      create: { name: "User", email: "user@test.com", password, role: "USER", active: true },
    }),
  ]);

  console.log("Seeded users:", users.map((u) => `${u.email} (${u.role})`).join(", "));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
