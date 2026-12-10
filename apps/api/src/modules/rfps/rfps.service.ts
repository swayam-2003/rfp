import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { z } from 'zod';
import { Events } from '../../common/events/events';
import {
  extractUploadText,
  mergeUploadTexts,
} from '../../common/utils/extract-upload-text';
import { ObjectPathBuilder } from '../../infra/storage/object-path.builder';
import { buildPaginated } from '../../common/utils/paginate';
import { AuthUser } from '../../common/types/auth-user';
import { FileStoragePort } from '../../infra/storage/file-storage.port';
import { PrismaService } from '../../database/prisma.service';
import { AiService } from '../ai/ai.service';
import { CategoriesService } from '../categories/categories.service';
import { RfpRepository } from './repositories/rfp.repository';

const suggestSchema = z.object({
  categorySlug: z.string(),
  confidence: z.number(),
});

const intakeSchema = z.object({
  title: z.string().optional(),
  clientName: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedValue: z.number().optional(),
  categorySlug: z.string().optional(),
  categoryConfidence: z.number().optional(),
  summary: z.string().optional(),
});

@Injectable()
export class RfpsService {
  constructor(
    private readonly rfps: RfpRepository,
    private readonly categories: CategoriesService,
    private readonly storage: FileStoragePort,
    private readonly objectPaths: ObjectPathBuilder,
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly ai: AiService,
  ) {}

  async create(
    user: AuthUser,
    dto: {
      title: string;
      clientName: string;
      categoryId: string;
      dueDate?: string;
      estimatedValue?: number;
      intakeNotes?: string;
    },
    files: Express.Multer.File[],
  ) {
    if (!files?.some((f) => f.buffer?.length)) {
      throw new BadRequestException('Attach at least one file');
    }
    await this.categories.getOrFail(user.organizationId, dto.categoryId);
    const rfp = await this.rfps.create({
      organizationId: user.organizationId,
      ownerId: user.userId,
      categoryId: dto.categoryId,
      title: dto.title,
      clientName: dto.clientName,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      estimatedValue: dto.estimatedValue?.toString(),
      parseProgress: dto.intakeNotes?.trim()
        ? ({ intakeNotes: dto.intakeNotes.trim() } as never)
        : undefined,
    });
    await this.saveFiles(user.organizationId, rfp.id, files);
    this.events.emit(Events.RfpCreated, {
      rfpId: rfp.id,
      organizationId: rfp.organizationId,
    });
    return rfp;
  }

  async list(
    organizationId: string,
    query: {
      categoryId?: string;
      stage?: string;
      ownerId?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const { items, total } = await this.rfps.findMany(organizationId, {
      categoryId: query.categoryId,
      stage: query.stage as never,
      ownerId: query.ownerId,
      search: query.search,
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return buildPaginated(items, total, page, pageSize);
  }

  async getOrFail(organizationId: string, id: string) {
    const rfp = await this.rfps.findById(organizationId, id);
    if (!rfp) {
      throw new NotFoundException('RFP not found');
    }
    return rfp;
  }

  async patch(organizationId: string, id: string, data: Record<string, unknown>) {
    await this.getOrFail(organizationId, id);
    return this.rfps.update(organizationId, id, data);
  }

  async moveCategory(organizationId: string, id: string, categoryId: string) {
    await this.categories.getOrFail(organizationId, categoryId);
    await this.getOrFail(organizationId, id);
    return this.rfps.update(organizationId, id, {
      category: { connect: { id: categoryId } },
    });
  }

  async extractIntake(user: AuthUser, files: Express.Multer.File[]) {
    if (!files?.some((f) => f.buffer?.length)) {
      throw new BadRequestException('Attach at least one file');
    }
    const organizationId = user.organizationId;
    const texts: string[] = [];
    for (const file of files) {
      const part = await extractUploadText(file);
      if (part) texts.push(part);
    }
    const merged = mergeUploadTexts(texts);
    const fileNames = files.map((f) => f.originalname).join(', ');
    const categories = await this.categories.list(organizationId);
    const slugLines = categories
      .map((c) => `- ${c.slug}: ${c.name}`)
      .join('\n');

    const extracted = await this.ai.generateJson({
      organizationId,
      userId: user.userId,
      purpose: 'extract-intake',
      system: `Extract RFP intake metadata from solicitation text. Pick categorySlug from this list only:\n${slugLines}\nReply JSON only. dueDate as YYYY-MM-DD if found.`,
      user: merged || `Filenames: ${fileNames}`,
      schema: intakeSchema,
    });

    const match = categories.find(
      (c) => c.slug === extracted.categorySlug,
    );

    return {
      title:
        extracted.title?.trim() ||
        files[0]?.originalname?.replace(/\.[^.]+$/, '') ||
        undefined,
      clientName: extracted.clientName?.trim() || undefined,
      dueDate: extracted.dueDate?.trim() || undefined,
      estimatedValue: extracted.estimatedValue,
      summary: extracted.summary?.trim(),
      category: match
        ? {
            categoryId: match.id,
            slug: match.slug,
            name: match.name,
            confidence: extracted.categoryConfidence ?? 0.5,
          }
        : extracted.categorySlug
          ? {
              slug: extracted.categorySlug,
              confidence: extracted.categoryConfidence ?? 0.3,
            }
          : undefined,
      textLength: merged.length,
    };
  }

  async suggestCategory(user: AuthUser, id: string) {
    const organizationId = user.organizationId;
    const rfp = await this.getOrFail(organizationId, id);
    const text = await this.prisma.rfpFile
      .findMany({ where: { rfpId: id } })
      .then((files) => files.map((f) => f.filename).join(' '));
    return this.ai.generateJson({
      organizationId,
      userId: user.userId,
      purpose: 'suggest-category',
      system: 'Suggest category slug',
      user: `${rfp.title} ${text}`,
      schema: suggestSchema,
    });
  }

  async addFiles(organizationId: string, rfpId: string, files: Express.Multer.File[]) {
    if (!files?.some((f) => f.buffer?.length)) {
      throw new BadRequestException('Attach at least one file');
    }
    await this.getOrFail(organizationId, rfpId);
    await this.saveFiles(organizationId, rfpId, files);
    return this.prisma.rfpFile.findMany({ where: { rfpId } });
  }

  progress(organizationId: string, id: string) {
    return this.getOrFail(organizationId, id).then((r) => ({
      parseStatus: r.parseStatus,
      parseProgress: r.parseProgress,
    }));
  }

  private async saveFiles(
    organizationId: string,
    rfpId: string,
    files: Express.Multer.File[],
  ) {
    for (const file of files ?? []) {
      const key = this.objectPaths.build({
        organizationId,
        entity: 'rfps',
        entityId: rfpId,
        fileName: file.originalname,
      });
      await this.storage.put(key, file.buffer, file.mimetype);
      await this.prisma.rfpFile.create({
        data: {
          rfpId,
          key,
          filename: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
        },
      });
    }
  }
}