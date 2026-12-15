/**
 * 11 - Answer: recommend owners (routing).
 * Ported from XpediOo Studio recommendOwners().
 */

export interface TeamOrPerson {
  id: string;
  name: string;
  roleOrLead: string;
  products: string;
  isTeam?: boolean;
}

export function buildRecommendOwnersPrompt(
  company: string,
  teamList: TeamOrPerson[],
  questions: Array<{ index: number; section: string; text: string }>,
): string {
  const list = teamList
    .map(
      (t) =>
        `${t.isTeam ? 't:' : ''}${t.id} | ${t.isTeam ? 'TEAM ' : ''}${t.name} | ${t.roleOrLead} | ${t.products}`,
    )
    .join('\n');

  const qs = questions
    .map(
      (q) =>
        `${q.index} | ${q.section || ''} | ${String(q.text || '').replace(/\s+/g, ' ').slice(0, 320)}`,
    )
    .join('\n');

  return `You route RFP questions to the team or product owner best placed to check the answer, for ${company}.
TEAMS AND PEOPLE (id | name | role or lead | products):
${list}

For each question pick ONE id. Prefer a TEAM when its products clearly fit; pick a person when one person's products fit better or no team fits. Questions on pricing, licensing, licence models, cost, AMC / ATS, payment terms, commercial terms and conditions or discounts go to a Sales team or person (role or products mention sales, pricing, commercials or licensing) when one exists. Use "" when nobody clearly fits, or for legal, eligibility, company credentials or submission format (the RFP owner handles those).
Give "why" in at most 10 words, naming the product or area that matches.
Return ONLY JSON: [{"k":0,"p":"<id or empty>","why":""}]

QUESTIONS:
${qs}`;
}

export const RECOMMEND_OWNERS_SYSTEM = '';
