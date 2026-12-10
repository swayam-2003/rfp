export const RFP_GLOSSARY: Record<string, string> = {
  EMD:
    'Earnest Money Deposit: a refundable bid security (bank guarantee, DD or online payment) that shows you are serious. Missing or wrong EMD usually means rejection. MSME/Udyam-registered firms are often exempt.',
  PBG:
    'Performance Bank Guarantee: given after you win (often 3–10% of contract value) to guarantee delivery. Returned after the warranty or contract period.',
  MAF:
    'Manufacturer Authorisation Form: a letter from the product maker (OEM) authorising a partner to bid with its product.',
  BoQ:
    "Bill of Quantities: the buyer's price sheet listing every item and quantity. You fill unit prices in exactly their format.",
  L1: 'Lowest-price bidder. In L1 tenders, the technically qualified bidder with the lowest price wins.',
  QCBS:
    'Quality and Cost Based Selection: technical score and price are combined (e.g. 70:30), so quality can beat a lower price.',
  Corrigendum:
    'An official change the buyer issues after the RFP: new dates, changed requirements or answers. Always check for these before submitting.',
  'Pre-bid query':
    'Questions bidders send before a deadline to clarify the RFP. Answers are published to all bidders and become part of the RFP.',
  Deviation:
    "Anywhere your response doesn't fully meet a requirement (partial, customisation, roadmap, third-party or not compliant). Management signs these off.",
  DSC:
    'Digital Signature Certificate (Class 3) used to sign and upload bids on government e-procurement portals.',
  GeM: "Government e-Marketplace: India's online procurement portal for government buyers.",
  CPPP:
    'Central Public Procurement Portal (eprocure.gov.in) where central government tenders are published.',
  'Make in India':
    'Public procurement preference for local content. Class-I suppliers (50%+ local content) get preference; you declare it in a self-certificate.',
  'Integrity pact':
    'An anti-corruption agreement between buyer and bidder, often required for larger PSU tenders.',
  'Compliance matrix':
    'The table listing every requirement with your compliance status and response. Usually the heart of the technical evaluation.',
  'Go/No-Go':
    'The early decision whether bidding is worth the effort, based on fit, eligibility, effort, value and chance of winning.',
  SLA:
    'Service Level Agreement: committed response/resolution times and uptime, often with penalties if missed.',
  'Bid validity':
    "How long your offer stays open after submission (often 90–180 days). Prices can't change during it.",
}

export const WORKSPACE_GLOSSARY: Record<string, string> = {
  'Approved facts':
    'Checked statements and numbers about your company and product (uptime, customer count, certifications, deployment options) that must read the same in every answer. The AI drafts from these first.',
  'Answer library':
    'Answers you have approved before. Every approval adds to it, so similar questions in future RFPs draft faster and with higher confidence.',
  Confidence:
    'How sure the AI is about a drafted answer: High (backed by approved facts or past answers), Medium or Low (little evidence; check carefully).',
  'Compliance status':
    'How far an answer meets a requirement: Fully compliant, Partially compliant, Customisation, Third-party, Roadmap or Not compliant. Anything other than Fully compliant is a deviation.',
  'Needs input':
    'A question you cannot answer alone yet. Marking it opens the assign panel so you can ask one or more colleagues.',
  'Ask (assignment)':
    'A request to a colleague or team to answer or review a question by a due date. Their reply is an input; only the RFP owner decides the final answer.',
  'Suggested owner':
    'The person or team the workspace recommends for a question, based on its topic (for example, commercial questions to Sales). You choose to send it, pick someone else, or keep it.',
  'Team lead':
    'The person who receives questions sent to a team by default. An Admin can change this so every member receives them.',
  'SME confirmation':
    'A Yes, Partly or No from a subject-matter expert, with an optional note. The AI writes the answer from it, and it can be saved as an approved fact.',
  'Product gap':
    'An internal tag on an answer that meets a requirement on paper but is not in the product today. Never exported and hidden from Sales.',
  Planned:
    'A product gap that is on the roadmap, usually with a target date.',
  'Under consideration':
    'A product gap the product team has not committed to yet.',
  'Commitment risk':
    'A product gap whose answer tells the buyer "Fully compliant". If it becomes part of a contract, it is a promise to deliver.',
  Vertical:
    "The buyer's industry (for example Banking & financial services). Each vertical has a playbook the AI uses when planning and drafting.",
  'Executive summary':
    'A one-page brief of an RFP for top management: status, decision, answers, open questions, risks and product gaps.',
  Stage:
    'Where an RFP is: Qualify, Drafting, Review, Ready, Submitted, then Won, Lost or No-Go.',
  OEM: 'Original Equipment Manufacturer: the company that makes the product. When a partner bids, the OEM supports them with letters such as the MAF.',
  ATS: 'Annual Technical Support: yearly support and updates after the warranty period.',
  SOW: 'Statement of Work: what will be delivered, by whom, when, and on what terms.',
}

export function allGlossaryTerms(): Record<string, string> {
  return { ...RFP_GLOSSARY, ...WORKSPACE_GLOSSARY }
}