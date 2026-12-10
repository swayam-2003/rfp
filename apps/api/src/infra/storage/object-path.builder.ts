import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AppConfigService } from '../../config/app-config.service';

export type ObjectPathInput = {
  organizationId: string;
  entity: string;
  entityId: string;
  fileName: string;
};

@Injectable()
export class ObjectPathBuilder {
  constructor(private readonly config: AppConfigService) {}

  build(input: ObjectPathInput): string {
    const prefix = this.config.objectStorage.keyPrefix.replace(/^\/+|\/+$/g, '');
    const safeName = input.fileName.replace(/[^\w.\-()+ ]/g, '_');
    const unique = `${randomUUID()}-${safeName}`;
    const segments = [prefix, input.organizationId, input.entity, input.entityId, unique];
    return segments.filter(Boolean).join('/');
  }
}