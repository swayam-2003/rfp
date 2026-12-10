import { Module } from '@nestjs/common';
import { DomainsController } from './domains.controller';
import { DomainsService } from './domains.service';
import { DomainRepository } from './repositories/domain.repository';
import { PrismaDomainRepository } from './repositories/prisma-domain.repository';

@Module({
  controllers: [DomainsController],
  providers: [
    DomainsService,
    { provide: DomainRepository, useClass: PrismaDomainRepository },
  ],
  exports: [DomainsService, DomainRepository],
})
export class DomainsModule {}