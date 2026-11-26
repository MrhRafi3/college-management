import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Algorithm, hash } from '@node-rs/argon2';
import { AccountStatus, PrismaClient } from '../src/generated/prisma/client.js';
import { SYSTEM_ROLES, seedBaselineReferenceData } from '../src/prisma/baseline-seed.js';

async function main(): Promise<void> {
  const connectionString =
    process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev';

  const adapter = new PrismaPg({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const seeded = await seedBaselineReferenceData(prisma);
    console.log(
      `[seed] Baseline reference data ready (institution=${seeded.institutionId}, programs=2, departments=17, roles=4).`,
    );

    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      if (process.env.NODE_ENV === 'production' && adminPassword.length < 12) {
        throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters in production');
      }
      const passwordHash = await hash(adminPassword, {
        algorithm: Algorithm.Argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });

      const superAdminRole = await prisma.role.findUniqueOrThrow({
        where: { code: SYSTEM_ROLES.SUPER_ADMIN },
      });

      const user = await prisma.user.upsert({
        where: { email: adminEmail },
        update: {
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          isActive: true,
        },
        create: {
          email: adminEmail,
          fullName: 'Institutional Super Admin',
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: new Date(),
          isActive: true,
        },
      });

      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: superAdminRole.id } },
        update: {},
        create: { userId: user.id, roleId: superAdminRole.id },
      });

      console.log(`[seed] Provisioned Super Admin account for ${adminEmail}.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('[seed] Failed:', error);
  process.exit(1);
});
