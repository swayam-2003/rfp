import { Body, Controller, Param, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { StudioPermissionService } from '../access/studio-permission.service';
import { WorkspaceAccessService } from '../access/workspace-access.service';
import { RfpWorkspaceService } from '../rfp-workspace/rfp-workspace.service';
import { AiCompletionRequestDto } from './dto/ai-completion-request.dto';
import { RfpAiCompletionService } from './rfp-ai-completion.service';

@ApiTags('workspace-ai')
@ApiBearerAuth()
@Controller('workspace/ai')
export class RfpAiCompletionController {
  constructor(
    private readonly completion: RfpAiCompletionService,
    private readonly workspace: RfpWorkspaceService,
    private readonly permissions: StudioPermissionService,
    private readonly access: WorkspaceAccessService,
  ) {}

  @Post('complete')
  async streamCompletion(
    @CurrentUser() user: AuthUser,
    @Body() body: AiCompletionRequestDto,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    try {
      const result =
        body.purpose === 'xpedioo-assistant' || body.context
          ? await this.completion.runAssistantChat(user, body.prompt, {
              ...(body.context ?? {}),
            })
          : await this.completion.runPrompt(
              user,
              body.prompt,
              Boolean(body.json),
            );
      if ('text' in result && typeof result.text === 'string') {
        send('delta', { t: result.text });
        send('done', { text: result.text });
      } else {
        send('done', result);
      }
    } catch (error) {
      send('error', {
        code: 'ai_error',
        message: error instanceof Error ? error.message : 'AI error',
      });
    }
    res.end();
  }

  @Post('rfps/:rfpId/requirements/:requirementId/draft')
  async draftAnswer(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
    @Param('requirementId') requirementId: string,
  ) {
    const isAssignee = await this.access.isAssigneeForRequirement(
      user,
      rfpId,
      requirementId,
    );
    await this.permissions.assertCan(user, 'answer.draft', { isAssignee });
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const requirements = await this.workspace.listRequirements(user, rfpId);
    const row = requirements.find((r) => r.id === requirementId);
    const buyer =
      typeof rfp['buyer'] === 'string' ? (rfp['buyer'] as string) : undefined;
    const drafted = await this.completion.draftRequirementAnswer(
      user,
      String(row?.data.text ?? ''),
      buyer,
    );
    await this.workspace.patchRequirement(user, rfpId, requirementId, {
      ...drafted,
      status: 'draft',
    });
    return drafted;
  }
}