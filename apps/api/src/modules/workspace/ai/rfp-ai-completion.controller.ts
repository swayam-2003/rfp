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
      {
        company: String(rfp['company'] ?? ''),
        product: String(rfp['product'] ?? ''),
        buyer: buyer ?? 'unknown',
        segment: String(rfp['segment'] ?? 'enterprise'),
        rfpTitle: String(rfp['title'] ?? ''),
        approachEmphasis: String(rfp['approachEmphasis'] ?? ''),
      },
    );
    await this.workspace.patchRequirement(user, rfpId, requirementId, {
      answer: drafted.answer,
      compliance: drafted.compliance,
      confidence: drafted.confidence,
      status: drafted.status,
      source: drafted.source,
      sourcesUsed: drafted.sourcesUsed,
    });
    return drafted;
  }

  @Post('rfps/:rfpId/assess')
  async assessRfp(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
  ) {
    await this.permissions.assertCan(user, 'rfp.manage');
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const reqRows = await this.workspace.listRequirements(user, rfpId);
    const sampleLines = reqRows
      .slice(0, 15)
      .map(
        (row, i) =>
          `${i + 1}. [${String(row.data?.section ?? '')}] ${String(row.data?.text ?? '').slice(0, 280)}`,
      )
      .join('\n');
    const assessment = await this.completion.assessRfp(user, {
      ...rfp,
      requirementsSample: sampleLines,
      sampleCount: Math.min(15, reqRows.length),
    });
    const patch: Record<string, unknown> = {
      assessment,
      assessedAt: Date.now(),
    };
    const goDecision = String(rfp['goDecision'] ?? '').trim();
    const stage = String(rfp['stage'] ?? '');
    if (!goDecision && stage !== 'Won' && stage !== 'Lost' && stage !== 'No Go') {
      patch.stage = 'Qualify';
    }
    await this.workspace.patchRfp(user, rfpId, patch);
    return assessment;
  }

  @Post('rfps/:rfpId/decide-regret')
  async regretLetter(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
    @Body() body: { reason?: string },
  ) {
    await this.permissions.assertCan(user, 'rfp.manage');
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const letter = await this.completion.generateRegretLetter(
      user,
      rfp,
      body.reason,
    );
    await this.workspace.patchRfp(user, rfpId, {
      regretLetter: letter,
    });
    return { letter };
  }

  @Post('rfps/:rfpId/approach')
  async generateApproach(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
  ) {
    await this.permissions.assertCan(user, 'rfp.manage');
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const approach = await this.completion.generateApproach(user, rfp);
    await this.workspace.patchRfp(user, rfpId, {
      approach,
      approachEmphasis: approach.emphasis ?? '',
    });
    return approach;
  }

  @Post('rfps/:rfpId/auto-after-go')
  async autoAfterGo(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
  ) {
    await this.permissions.assertCan(user, 'answer.draft');
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const requirements = await this.workspace.listRequirements(user, rfpId);
    const buyer =
      typeof rfp['buyer'] === 'string' ? (rfp['buyer'] as string) : undefined;
    let drafted = 0;
    for (const row of requirements) {
      const answer = String(row.data.answer ?? '').trim();
      if (answer) continue;
      const text = String(row.data.text ?? '').trim();
      if (!text) continue;
      const result = await this.completion.draftRequirementAnswer(
        user,
        text,
        buyer,
        {
          company: String(rfp['company'] ?? ''),
          product: String(rfp['product'] ?? ''),
          buyer: buyer ?? 'unknown',
          segment: String(rfp['segment'] ?? 'enterprise'),
          rfpTitle: String(rfp['title'] ?? ''),
          approachEmphasis: String(rfp['approachEmphasis'] ?? ''),
        },
      );
      await this.workspace.patchRequirement(user, rfpId, row.id, {
        answer: result.answer,
        compliance: result.compliance,
        confidence: result.confidence,
        status: result.status,
        source: result.source,
        sourcesUsed: result.sourcesUsed,
      });
      if (result.answer.trim()) drafted += 1;
    }
    return { drafted, total: requirements.length };
  }

  @Post('rfps/:rfpId/emails')
  async generateEmails(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
  ) {
    await this.permissions.assertCan(user, 'export');
    const rfp = await this.workspace.getRfpById(user, rfpId);
    const emails = await this.completion.generateStakeholderEmails(user, rfp);
    await this.workspace.patchRfp(user, rfpId, { emails });
    return emails;
  }
}