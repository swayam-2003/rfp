import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import {
  CreatePersonDto,
  UpdatePersonDto,
} from '../../studio-iam/dto/patch-access-config.dto';
import { UsersService } from '../../users/users.service';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { TeamDirectoryService } from './team-directory.service';

@ApiTags('workspace-directory')
@ApiBearerAuth()
@Controller('workspace/directory')
export class WorkspaceDirectoryController {
  constructor(
    private readonly users: UsersService,
    private readonly documents: DocumentRecordRepository,
    private readonly team: TeamDirectoryService,
  ) {}

  @Get('users')
  async searchUsers(@CurrentUser() user: AuthUser, @Query('q') q?: string) {
    const needle = (q ?? '').trim().toLowerCase();
    const rows = await this.users.list(user.organizationId);
    return rows
      .filter(
        (row) =>
          !needle ||
          row.name.toLowerCase().includes(needle) ||
          row.email.toLowerCase().includes(needle),
      )
      .slice(0, 20)
      .map((row) => ({ id: row.id, name: row.name, email: row.email }));
  }

  @Post('profiles')
  async resolveProfiles(
    @CurrentUser() user: AuthUser,
    @Body('ids') ids: string[],
  ) {
    const out: Record<string, { id: string; name: string; email?: string }> =
      {};
    const orgUsers = await this.users.list(user.organizationId);
    for (const id of ids ?? []) {
      const match = orgUsers.find((u) => u.id === id);
      if (match) {
        out[id] = { id, name: match.name, email: match.email };
        continue;
      }
      const legacy = await this.documents.getDocument(
        user.organizationId,
        '_names',
        id,
      );
      if (legacy && typeof legacy.name === 'string') {
        out[id] = { id, name: legacy.name };
      }
    }
    return out;
  }

  @Get('people')
  listPeople(@CurrentUser() user: AuthUser) {
    return this.team.list(user);
  }

  /** Declared before :id routes so "suggest" is not captured as an id. */
  @Get('people/suggest')
  async suggest(
    @CurrentUser() user: AuthUser,
    @Query('text') text?: string,
  ) {
    const people = await this.team.list(user);
    return this.team.suggestOwners(people, text ?? '');
  }

  @Post('people')
  createPerson(@CurrentUser() user: AuthUser, @Body() body: CreatePersonDto) {
    return this.team.create(user, body);
  }

  @Patch('people/:id')
  updatePerson(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdatePersonDto,
  ) {
    return this.team.update(user, id, body);
  }

  @Delete('people/:id')
  deletePerson(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.team.remove(user, id);
  }
}
