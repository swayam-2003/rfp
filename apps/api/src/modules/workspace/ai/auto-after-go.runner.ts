import type { AuthUser } from '../../../common/types/auth-user';
import type { RfpAiCompletionService } from './rfp-ai-completion.service';
import type { RfpWorkspaceService } from '../rfp-workspace/rfp-workspace.service';

export type AutoDraftProgress = {
  phase: 'drafting';
  done: number;
  total: number;
  drafted: number;
};

export async function runAutoAfterGo(
  workspace: RfpWorkspaceService,
  completion: RfpAiCompletionService,
  user: AuthUser,
  rfpId: string,
  onProgress?: (p: AutoDraftProgress) => void,
): Promise<{ drafted: number; total: number }> {
  const rfp = await workspace.getRfpById(user, rfpId);
  const requirements = await workspace.listRequirements(user, rfpId);
  const buyer =
    typeof rfp['buyer'] === 'string' ? (rfp['buyer'] as string) : undefined;
  const total = requirements.length;
  let drafted = 0;
  let done = 0;
  for (const row of requirements) {
    done += 1;
    const answer = String(row.data.answer ?? '').trim();
    const text = String(row.data.text ?? '').trim();
    if (!answer && text) {
      const result = await completion.draftRequirementAnswer(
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
      await workspace.patchRequirement(user, rfpId, row.id, {
        answer: result.answer,
        compliance: result.compliance,
        confidence: result.confidence,
        status: result.status,
        source: result.source,
        sourcesUsed: result.sourcesUsed,
      });
      if (result.answer.trim()) drafted += 1;
    }
    onProgress?.({ phase: 'drafting', done, total, drafted });
  }
  return { drafted, total };
}