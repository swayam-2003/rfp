export type RequirementProgressRow = {
  status?: string;
  answer?: string;
  compliance?: string;
  confidence?: string;
};

export type RfpProgressSummary = {
  total: number;
  approved: number;
  drafted: number;
  needs: number;
  deviations: number;
  percentApproved: number;
};

function isDeviation(compliance?: string): boolean {
  const value = (compliance ?? '').toLowerCase();
  return value.includes('partial') || value.includes('not comply');
}

export function calculateRfpProgress(
  requirements: RequirementProgressRow[],
): RfpProgressSummary {
  const total = requirements.length;
  const approved = requirements.filter((r) => r.status === 'approved').length;
  const drafted = requirements.filter((r) => Boolean(r.answer?.trim())).length;
  const needs = requirements.filter(
    (r) =>
      r.status !== 'approved' &&
      (r.confidence === 'Low' ||
        r.compliance === 'Needs input' ||
        !r.answer?.trim()),
  ).length;
  const deviations = requirements.filter((r) => isDeviation(r.compliance)).length;
  return {
    total,
    approved,
    drafted,
    needs,
    deviations,
    percentApproved: total ? Math.round((approved / total) * 100) : 0,
  };
}