import "../src/config/index";
import bcrypt from "bcrypt";
import { prisma } from "../src/lib/prisma";
import { RbacService } from "../src/modules/rbac/rbac.service";
import { SUPER_ADMIN_EMAIL } from "../src/modules/rbac/rbac.constants";

const seed = async () => {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (adminPassword) {
    const existingAdmin = await prisma.user.findUnique({
      where: { email: SUPER_ADMIN_EMAIL },
      select: { id: true },
    });

    if (!existingAdmin) {
      const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
      const hashedPassword = await bcrypt.hash(adminPassword, saltRounds);

      await prisma.user.create({
        data: {
          name: process.env.SEED_ADMIN_NAME || "Shop Flow Super Admin",
          email: SUPER_ADMIN_EMAIL,
          password: hashedPassword,
          type: "ADMIN",
        },
      });
      console.log(`Created super admin account: ${SUPER_ADMIN_EMAIL}`);
    } else {
      console.log(`Super admin account already exists: ${SUPER_ADMIN_EMAIL}`);
    }
  }

  await RbacService.bootstrapDefaults();
  console.log("Seeded default permissions and SUPER_ADMIN role.");
};

seed()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
