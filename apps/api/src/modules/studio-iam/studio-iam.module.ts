import { Module } from '@nestjs/common';

/**
 * Studio User Administration package (DTOs + seed helpers).
 * Runtime services (`AccessConfigService`, `TeamDirectoryService`,
 * `StudioMemberService`, permission guard) are registered on WorkspaceModule
 * to keep document-store DI in one place.
 *
 * - DTOs: `./dto/patch-access-config.dto`
 * - Seed: `./studio-people.seed` (Swayam, Jay, Madhu, Guna, Alameen)
 * - Member app service: `./studio-member.service`
 */
@Module({})
export class StudioIamModule {}
