import { Prisma, Role, type PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/** Active @eximietassoftware.com rows from sys_users CSV (allowlist). */
export const STUDIO_SEED_PEOPLE = [
  {
    email: 'swayam.vasudev@eximietassoftware.com',
    name: 'Swayam Nayak',
    studioRole: 'admin' as const,
    prismaRole: Role.ADMIN,
  },
  {
    email: 'jay.sridharan@eximietassoftware.com',
    name: 'Jayandharan Sridharan',
    studioRole: 'bid' as const,
    prismaRole: Role.MANAGER,
  },
  {
    email: 'madhu.kodati@eximietassoftware.com',
    name: 'Madhu Kodati',
    studioRole: 'po' as const,
    prismaRole: Role.CONTRIBUTOR,
  },
  {
    email: 'gunasekar.g@eximietassoftware.com',
    name: 'Gunasekar G',
    studioRole: 'po' as const,
    prismaRole: Role.CONTRIBUTOR,
  },
  {
    email: 'alameen.kh@eximietassoftware.com',
    name: 'Alameen K H',
    studioRole: 'po' as const,
    prismaRole: Role.CONTRIBUTOR,
  },
] as const;

export type SeededStudioPerson = {
  userId: string;
  email: string;
  name: string;
  studioRole: string;
};

/**
 * Upsert Prisma users + document-store team rows + access/config members.
 * Does not import Platform password hashes.
 */
export async function seedStudioPeople(
  prisma: PrismaClient,
  organizationId: string,
  passwordPlain: string,
  ownerUserId?: string,
): Promise<SeededStudioPerson[]> {
  const passwordHash = await bcrypt.hash(passwordPlain, 10);
  const seeded: SeededStudioPerson[] = [];
  const members: Record<string, string> = {};

  for (const person of STUDIO_SEED_PEOPLE) {
    let user = await prisma.user.findFirst({
      where: { organizationId, email: person.email },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          organizationId,
          email: person.email,
          name: person.name,
          role: person.prismaRole,
          passwordHash,
          isActive: true,
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: person.name,
          role: person.prismaRole,
          isActive: true,
          ...(user.passwordHash ? {} : { passwordHash }),
        },
      });
    }
    members[user.id] = person.studioRole;
    seeded.push({
      userId: user.id,
      email: person.email,
      name: person.name,
      studioRole: person.studioRole,
    });
  }

  const swayam = seeded.find((s) => s.email.startsWith('swayam.'));
  const ownerId = swayam?.userId ?? ownerUserId ?? seeded[0]?.userId ?? '';

  const existing = await prisma.workspaceDocument.findUnique({
    where: {
      organizationId_collectionPath_documentId: {
        organizationId,
        collectionPath: 'access',
        documentId: 'config',
      },
    },
  });
  const prev = (existing?.payload as Record<string, unknown>) ?? {};
  const prevMembers = {
    ...((prev.members as Record<string, string>) ?? {}),
    ...members,
  };
  if (ownerId) prevMembers[ownerId] = 'admin';

  const accessData = {
    defaultRole: (prev.defaultRole as string) || 'po',
    members: prevMembers,
    ownerUserId: (prev.ownerUserId as string) || ownerId,
    matrix: prev.matrix ?? {},
    mgmtMode: (prev.mgmtMode as string) || 'both',
    teamMode: (prev.teamMode as string) || 'lead',
    certDays: (prev.certDays as number[]) || [90, 30, 7],
  };

  await prisma.workspaceDocument.upsert({
    where: {
      organizationId_collectionPath_documentId: {
        organizationId,
        collectionPath: 'access',
        documentId: 'config',
      },
    },
    create: {
      organizationId,
      collectionPath: 'access',
      documentId: 'config',
      payload: accessData as Prisma.InputJsonValue,
      createdByUserId: ownerId || undefined,
      updatedByUserId: ownerId || undefined,
    },
    update: {
      payload: accessData as Prisma.InputJsonValue,
      updatedByUserId: ownerId || undefined,
    },
  });

  const teamPeople = [
    ...seeded,
    ...Object.entries(prevMembers)
      .filter(([userId]) => !seeded.some((s) => s.userId === userId))
      .map(([userId, studioRole]) => ({
        userId,
        email: '',
        name: '',
        studioRole,
      })),
  ];

  for (const person of teamPeople) {
    const seededHit = seeded.find((s) => s.userId === person.userId);
    const dbUser = seededHit
      ? null
      : await prisma.user.findUnique({ where: { id: person.userId } });
    const name = seededHit?.name ?? dbUser?.name;
    const email = seededHit?.email ?? dbUser?.email;
    const userId = seededHit?.userId ?? dbUser?.id;
    if (!userId || !name || !email) continue;
    const teamId = `person-${userId.replace(/-/g, '').slice(0, 12)}`;
    const teamData = {
      name,
      email,
      department: '',
      module: '',
      userId,
      createdAt: Date.now(),
      by: 'seed',
    };
    await prisma.workspaceDocument.upsert({
      where: {
        organizationId_collectionPath_documentId: {
          organizationId,
          collectionPath: 'team',
          documentId: teamId,
        },
      },
      create: {
        organizationId,
        collectionPath: 'team',
        documentId: teamId,
        payload: teamData as Prisma.InputJsonValue,
        createdByUserId: userId,
        updatedByUserId: userId,
      },
      update: {
        payload: teamData as Prisma.InputJsonValue,
        updatedByUserId: userId,
      },
    });
  }

  return seeded;
}
