import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "@suite/database/client";

async function main() {
  const email = "admin@local.dev";
  const password = "Admin123456!";
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    console.log("Super admin já existe.");
    console.log(`Email: ${email}`);
    console.log(`Senha: ${password}`);
    return;
  }

  const user = await prisma.user.create({
    data: {
      name: "Super Admin",
      email,
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });

  console.log("Super admin criado com sucesso.");
  console.log(`ID: ${user.id}`);
  console.log(`Email: ${email}`);
  console.log(`Senha: ${password}`);
}

main()
  .catch((error) => {
    console.error("Erro no seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });