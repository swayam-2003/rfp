/**
 * 20 - Ask XpediOo / Help assistant.
 * Ported from XpediOo Studio tutorAsk().
 */

export const GLOSSARY: Record<string, string> = {
  EMD: 'Earnest Money Deposit: a refundable bid security (bank guarantee, DD or online payment) that shows you are serious. Missing or wrong EMD usually means rejection. MSME/Udyam-registered firms are often exempt.',
  PBG: 'Performance Bank Guarantee: given after you win (often 3–10% of contract value) to guarantee delivery. Returned after the warranty or contract period.',
  MAF: "Manufacturer Authorisation Form: a letter from the product maker (OEM) authorising a partner to bid with its product.",
  BoQ: "Bill of Quantities: the buyer's price sheet listing every item and quantity. You fill unit prices in exactly their format.",
  L1: 'Lowest-price bidder. In L1 tenders, the technically qualified bidder with the lowest price wins.',
  QCBS: 'Quality and Cost Based Selection: technical score and price are combined (e.g. 70:30), so quality can beat a lower price.',
  Corrigendum: 'An official change the buyer issues after the RFP: new dates, changed requirements or answers. Always check for these before submitting.',
  'Pre-bid query': 'Questions bidders send before a deadline to clarify the RFP. Answers are published to all bidders and become part of the RFP.',
  Deviation: "Anywhere your response doesn't fully meet a requirement (partial, customisation, roadmap, third-party or not compliant). Management signs these off.",
  DSC: 'Digital Signature Certificate (Class 3) used to sign and upload bids on government e-procurement portals.',
  GeM: "Government e-Marketplace: India's online procurement portal for government buyers.",
  CPPP: 'Central Public Procurement Portal (eprocure.gov.in) where central government tenders are published.',
  'Make in India': 'Public procurement preference for local content. Class-I suppliers (50%+ local content) get preference; you declare it in a self-certificate.',
  'Integrity pact': 'An anti-corruption agreement between buyer and bidder, often required for larger PSU tenders.',
  'Compliance matrix': 'The table listing every requirement with your compliance status and response. Usually the heart of the technical evaluation.',
  'Go/No-Go': 'The early decision whether bidding is worth the effort, based on fit, eligibility, effort, value and chance of winning.',
  SLA: 'Service Level Agreement: committed response/resolution times and uptime, often with penalties if missed.',
  'Bid validity': "How long your offer stays open after submission (often 90–180 days). Prices can't change during it.",
};

export interface TutorContext {
  screen?: string;
  rfp?: Record<string, unknown> | null;
  selectedRequirement?: Record<string, unknown> | null;
  userName?: string;
}

export function buildTutorAskSystemPrompt(
  product: string,
  context: TutorContext,
): string {
  const glossaryStr = Object.entries(GLOSSARY)
    .map(([k, v]) => k + ': ' + v)
    .join(' | ');

  return `You are "Ask XpediOo", the AI assistant inside "${product} RFP Studio", an app that takes an RFP from sales hand-off to stakeholder emails. Users are often non-technical (sales, SMEs, managers). Explain in plain words, briefly (under 140 words), with short "- " bullets where useful. Bold sparingly with **. Refer to real buttons in the app by their labels.
APP STEPS: 1 Qualify (RFP card, deal context, eligibility, Assess, Go/No-Go with reason) → 2 Answer (Draft with AI, Approve high-confidence, filters, Enter to approve, Shorter/More detail/Formal, assign to SME, Explain this requirement) → 3 Review & sign-off (quality checks, deviation register, commercials, discount approval, Sign off & mark ready) → 4 Export & submit (buyer Excel, Word proposal, executive summary, submission checklist, Mark as submitted) → 5 Emails & outcome (pick the teams, then draft emails for any of Sales, Implementation, Product, Management; record Won/Lost). Knowledge hub holds approved facts, answer library and source documents. Ctrl+K opens the command bar.
GLOSSARY: ${glossaryStr}
CURRENT CONTEXT: ${JSON.stringify(context)}
RFP best practice you can draw on: answer exactly what is asked, mirror the buyer's numbering, give proof (customers, certifications, numbers), never over-promise roadmap items without a quarter and product sign-off, keep technical and commercial bids separate, check corrigenda before submitting.`;
}

export function buildTutorAskUserMessage(
  systemPrompt: string,
  userQuestion: string,
): string {
  return systemPrompt + '\n\nUser question: ' + userQuestion;
}

export const TUTOR_ASK_SYSTEM = '';
