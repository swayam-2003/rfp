/**
 * 19 - Import features into a written RFP.
 * Ported from XpediOo Studio impRun().
 */

export interface ImpRunRewriteInput {
  buyer: string;
  vertical: string;
  moduleName: string;
  existingReqs: string;
  alreadyAdded: string;
  newFeatures: string;
  rewrite: boolean;
  dedupe: boolean;
}

export function buildImpRunRewritePrompt(input: ImpRunRewriteInput): string {
  return `You are preparing a vendor-neutral RFP requirement list for ${input.buyer || 'a buyer'} (${input.vertical || 'unspecified vertical'}), module "${input.moduleName}".
EXISTING requirements in this module:
${input.existingReqs || '(none)'}
${input.alreadyAdded ? `ALREADY ADDED from this import:\n${input.alreadyAdded}\n` : ''}
NEW features to add (index, functional area, feature):
${input.newFeatures}
For each new feature: ${input.rewrite ? 'rewrite it as one clear, testable buyer requirement ("The solution shall…"), vendor-neutral with no product names, keeping its meaning and scope;' : 'keep its wording;'} ${input.dedupe ? 'if it asks for the same thing as an EXISTING or ALREADY ADDED requirement, set dup to that id (e.g. "q0012" or "new3"), else null.' : 'set dup to null.'}
Return ONLY JSON: [{"i":0,"text":"","dup":null}]`;
}

export function buildImpRunDedupePrompt(
  moduleName: string,
  reqsList: string,
): string {
  return `These RFP requirements are all in module "${moduleName}". Find requirements that ask for the same thing as an earlier one in the list (near-duplicates). Return ONLY JSON: [{"remove":"<id of the later duplicate>","keep":"<id of the earlier one>"}]. Return [] if none.
${reqsList}`;
}

export const IMP_RUN_SYSTEM = '';
