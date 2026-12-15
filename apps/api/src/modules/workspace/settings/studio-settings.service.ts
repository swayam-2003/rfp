import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { StudioPermissionService } from '../access/studio-permission.service';

export type GeneralSettings = {
  company: string;
  product: string;
  tone: string;
};

const DEFAULT_GENERAL: GeneralSettings = {
  company: 'XpediOo (Eximietas Software)',
  product: 'XpediOo',
  tone: 'clear, confident and specific',
};

@Injectable()
export class StudioSettingsService {
  constructor(
    private readonly documents: DocumentRecordRepository,
    private readonly permissions: StudioPermissionService,
  ) {}

  async getGeneral(organizationId: string): Promise<GeneralSettings> {
    const raw = await this.documents.getDocument(
      organizationId,
      'settings',
      'general',
    );
    return {
      company: String(raw?.company ?? DEFAULT_GENERAL.company),
      product: String(raw?.product ?? DEFAULT_GENERAL.product),
      tone: String(raw?.tone ?? DEFAULT_GENERAL.tone),
    };
  }

  async patchGeneral(user: AuthUser, patch: Partial<GeneralSettings>) {
    await this.permissions.assertCan(
      user,
      'settings.manage',
      undefined,
      'Only Admins can change studio settings.',
    );
    const current = await this.getGeneral(user.organizationId);
    const next = {
      ...current,
      ...(patch.company !== undefined
        ? { company: String(patch.company).trim() }
        : {}),
      ...(patch.product !== undefined
        ? { product: String(patch.product).trim() }
        : {}),
      ...(patch.tone !== undefined ? { tone: String(patch.tone).trim() } : {}),
    };
    await this.documents.setDocument(
      user.organizationId,
      'settings',
      'general',
      next,
      user.userId,
    );
    return next;
  }
}
