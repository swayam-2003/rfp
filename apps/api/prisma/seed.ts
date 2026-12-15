import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { slugify } from '../src/common/utils/slugify';
import { seedStudioPeople } from '../src/modules/studio-iam/studio-people.seed';
import { seedWorkspaceFromLibrary } from './seed-workspace-from-library';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  'IT / Software',
  'Healthcare',
  'BFSI',
  'Retail & E-commerce',
  'Government',
  'Education',
  'Manufacturing',
  'Telecom',
  'Energy',
  'Logistics',
];

async function main() {
  const orgName = process.env.SEED_ORG_NAME ?? 'RFP Studio Demo Org';
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@rfpstudio.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error('Set SEED_ADMIN_PASSWORD in apps/api/.env before running seed.');
  }
  const adminName = process.env.SEED_ADMIN_NAME ?? 'Demo Admin';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  let org = await prisma.organization.findFirst({
    where: { name: orgName },
  });
  if (!org) {
    org = await prisma.organization.create({
      data: {
        name: orgName,
        settings: {
          confidenceThreshold: 0.8,
          autoApprove: false,
          defaultLlmModel: 'fake',
        },
      },
    });
  }

  let admin = await prisma.user.findFirst({
    where: { organizationId: org.id, email: adminEmail },
  });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        organizationId: org.id,
        email: adminEmail,
        name: adminName,
        role: Role.ADMIN,
        passwordHash,
      },
    });
  }

  for (const name of DEFAULT_CATEGORIES) {
    const slug = slugify(name);
    await prisma.category.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug } },
      create: {
        organizationId: org.id,
        name,
        slug,
        description: `${name} vertical`,
        defaultDueBufferDays: 2,
      },
      update: {},
    });
  }

  await seedWorkspaceFromLibrary(prisma, org.id, admin.id);

  const studioPeople = await seedStudioPeople(
    prisma,
    org.id,
    adminPassword,
    admin.id,
  );

  console.log('Seed complete:', {
    organizationId: org.id,
    adminEmail,
    adminId: admin.id,
    studioPeople: studioPeople.map((p) => ({
      email: p.email,
      role: p.studioRole,
    })),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());