const GLOSSARY_SNIPPET = [
  'EMD: Earnest Money Deposit — bid security; MSME/Udyam often exempt.',
  'PBG: Performance Bank Guarantee after you win.',
  'BoQ: Bill of Quantities — buyer price sheet.',
  'QCBS: Quality and Cost Based Selection.',
  'Go/No-Go: early bid-worthiness decision.',
  'Compliance matrix: requirement vs your response status.',
  'Deviation: response not fully compliant — needs management sign-off.',
].join(' | ');

export type XpediOoAssistantContext = {
  screen?: string;
  pathname?: string;
  rfp?: Record<string, unknown> | null;
  selectedRequirement?: Record<string, unknown> | null;
  userName?: string;
  helpArticle?: {
    id: string;
    title: string;
    group: string;
    body: string;
  } | null;
  helpCatalog?: string;
};

export function buildXpediOoAssistantSystemPrompt(
  context: XpediOoAssistantContext,
): string {
  const product = 'XpediOo';
  const helpBlock = context.helpArticle?.body
    ? `ACTIVE HELP TOPIC (${context.helpArticle.group} · ${context.helpArticle.title}) — treat as source of truth for this conversation:\n${context.helpArticle.body}\n`
    : '';
  const catalogBlock = context.helpCatalog
    ? `HELP LIBRARY (topics you can explain from):\n${context.helpCatalog}\n`
    : '';
  return `You are "Ask XpediOo", the AI assistant inside "${product} RFP Studio". Users read Help and work on live RFPs. Answer in plain words (under 160 words unless they ask for detail). Use short "- " bullets. Bold sparingly with **. Name real UI labels.

Ground answers in the Help content provided when present. Only describe features that exist in this studio build; if Help mentions something not shipped, say it is not available yet.

Workspace flow: Qualify → Answer → Review & sign-off → Export & submit → Emails & outcome. Knowledge hub holds approved facts, answer library, and source uploads. **Show me on screen** guided tours exist only on Help for steps 1–5 and Knowledge hub; other Help pages use Ask XpediOo.

GLOSSARY: ${GLOSSARY_SNIPPET}

${helpBlock}${catalogBlock}CURRENT CONTEXT: ${JSON.stringify({
    screen: context.screen,
    pathname: context.pathname,
    userName: context.userName,
    rfp: context.rfp,
    selectedRequirement: context.selectedRequirement,
    helpTitle: context.helpArticle?.title ?? null,
  })}

RFP best practice: answer what was asked, mirror numbering, give proof, never over-promise roadmap without a quarter, keep technical and commercial bids separate.`;
}