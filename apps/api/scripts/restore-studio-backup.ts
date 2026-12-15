/**
 * Restore classic XpediOo Studio backup JSON into Nest workspace documents.
 *
 * Usage:
 *   npx ts-node scripts/restore-studio-backup.ts [path-to-backup.json]
 *
 * Defaults to the Dec 2026 full-project backup sibling folder when present.
 */
import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { seedStudioPeople } from '../src/modules/studio-iam/studio-people.seed';

type BackupDoc = { id: string; data: Record<string, unknown> };
type BackupFile = {
  format: string;
  collections?: Record<string, BackupDoc[]>;
  blobs?: Record<string, { b64: string; type?: string }>;
  names?: Record<string, string>;
};

const ALLOWED = new Set([
  'xpedioo-rfp-studio-backup',
  'xpedioo-rfp-workspace-backup',
]);

function defaultBackupPath(): string {
  const candidates = [
    process.env.STUDIO_BACKUP_PATH,
    path.resolve(
      __dirname,
      '../../../../XpediOo RFP Studio - full project 2026-12-15/XpediOo RFP Studio - full project 2026-12-15/08 Full backup file (restore anywhere)/RFP Studio backup 2026-12-15.json',
    ),
    path.resolve(
      process.cwd(),
      '../../../XpediOo RFP Studio - full project 2026-12-15/XpediOo RFP Studio - full project 2026-12-15/08 Full backup file (restore anywhere)/RFP Studio backup 2026-12-15.json',
    ),
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(
    'Backup file not found. Pass an absolute path or set STUDIO_BACKUP_PATH.',
  );
}

function assertCollectionPath(collectionPath: string): void {
  const segments = String(collectionPath ?? '').split('/');
  const validLength = segments.length % 2 === 1;
  const safe =
    collectionPath &&
    validLength &&
    segments.every((s) => s && s !== '.' && s !== '..' && s.length <= 300);
  if (!safe) {
    throw new Error(`Bad collection path: ${collectionPath}`);
  }
}

async function main() {
  const backupPath = process.argv[2] || defaultBackupPath();
  const orgName = process.env.SEED_ORG_NAME ?? 'RFP Studio Demo Org';
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@rfpstudio.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error('Set SEED_ADMIN_PASSWORD in apps/api/.env');
  }

  console.log('Loading backup:', backupPath);
  const raw = fs.readFileSync(backupPath, 'utf8');
  const backup = JSON.parse(raw) as BackupFile;
  if (!ALLOWED.has(backup.format)) {
    throw new Error(`Unrecognized backup format: ${backup.format}`);
  }

  const prisma = new PrismaClient();
  try {
    const org = await prisma.organization.findFirst({ where: { name: orgName } });
    if (!org) {
      throw new Error(
        `Organization "${orgName}" not found. Run npm run seed first.`,
      );
    }
    const admin = await prisma.user.findFirst({
      where: { organizationId: org.id, email: adminEmail },
    });
    if (!admin) {
      throw new Error(`Admin ${adminEmail} not found. Run npm run seed first.`);
    }

    const collections = backup.collections ?? {};
    let records = 0;
    const paths = Object.keys(collections).sort();
    for (const collectionPath of paths) {
      assertCollectionPath(collectionPath);
      const docs = collections[collectionPath] ?? [];
      console.log(`  ${collectionPath}: ${docs.length} docs`);
      for (const doc of docs) {
        if (!doc?.id) continue;
        const payload = (doc.data ?? {}) as Prisma.InputJsonValue;
        await prisma.workspaceDocument.upsert({
          where: {
            organizationId_collectionPath_documentId: {
              organizationId: org.id,
              collectionPath,
              documentId: String(doc.id),
            },
          },
          create: {
            organizationId: org.id,
            collectionPath,
            documentId: String(doc.id),
            payload,
            createdByUserId: admin.id,
            updatedByUserId: admin.id,
          },
          update: {
            payload,
            updatedByUserId: admin.id,
          },
        });
        records += 1;
        if (records % 500 === 0) {
          console.log(`  … ${records} records`);
        }
      }
    }

    // Preserve Nest seed people + Demo Admin on the People roster after classic team overwrite.
    const studioPeople = await seedStudioPeople(
      prisma,
      org.id,
      adminPassword,
      admin.id,
    );

    const blobCount = Object.keys(backup.blobs ?? {}).length;
    console.log('Restore complete:', {
      organizationId: org.id,
      records,
      blobsInBackup: blobCount,
      blobsNote:
        'Binary blobs are available via Settings → Backup UI (API) or leave as document refs.',
      studioPeople: studioPeople.map((p) => p.email),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
