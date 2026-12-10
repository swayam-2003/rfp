import fs from 'node:fs';
import path from 'node:path';

const apiRoot = path.resolve(import.meta.dirname, '..');
const src = path.join(apiRoot, 'src');

function write(rel, content) {
  const file = path.join(src, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.trimStart() + '\n', 'utf8');
}

const files = {
  'modules/health/health.controller.ts': `
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw\`SELECT 1\`;
      return { status: 'ok', database: 'up' };
    } catch {
      return { status: 'degraded', database: 'down' };
    }
  }
}`,
  'modules/health/health.module.ts': `
import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

@Module({ controllers: [HealthController] })
export class HealthModule {}`,

  'modules/organizations/organizations.service.ts': `
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
    return { id: org.id, name: org.name, settings: org.settings };
  }

  async patchSettings(organizationId: string, settings: Record<string, unknown>) {
    const org = await this.prisma.organization.update({
      where: { id: organizationId },
      data: { settings },
    });
    return { id: org.id, name: org.name, settings: org.settings };
  }
}`,
  'modules/organizations/organizations.controller.ts': `
import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organization')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Get('settings')
  settings(@CurrentUser() user: AuthUser) {
    return this.service.getSettings(user.organizationId);
  }

  @Patch('settings')
  @Roles(Role.ADMIN)
  patch(
    @CurrentUser() user: AuthUser,
    @Body() body: { settings: Record<string, unknown> },
  ) {
    return this.service.patchSettings(user.organizationId, body.settings ?? {});
  }
}`,
  'modules/organizations/organizations.module.ts': `
import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';

@Module({
  controllers: [OrganizationsController],
  providers: [OrganizationsService],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}`,
};

// Extend in part 2 - run with node generate-modules.mjs after part 2 appended
for (const [rel, content] of Object.entries(files)) {
  write(rel, content);
}
console.log('Wrote', Object.keys(files).length, 'module files');