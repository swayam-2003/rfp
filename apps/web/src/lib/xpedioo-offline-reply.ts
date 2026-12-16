import type { HelpArticle } from '@/content/help'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { helpArticleFromLocation } from '@/lib/xpedioo-help-context'

export function isExplainIntent(prompt: string): boolean {
  const t = prompt.trim()
  if (/^Explain:/i.test(t)) return true
  if (t === 'Explain this step' || t === 'What should I do next?') return true
  if (/^explain this (step|topic|screen|requirement)/i.test(t)) return true
  return false
}

const FLOW =
  'Qualify → Answer → Review & sign-off → Export & submit → Emails & outcome'

export function wrapUserQuestionForAssistant(
  userQuestion: string,
  input: {
    pathname: string
    helpDocId?: string | null
    helpArticle?: HelpArticle | null
  },
): string {
  const q = userQuestion.trim()
  if (isExplainIntent(q) || q.includes('HELP —')) return q

  const help =
    input.helpArticle ??
    helpArticleFromLocation(input.pathname, input.helpDocId ?? null)
  const helpSnippet = help
    ? `\n\n[Context from Help — "${help.title}" only; do not paste verbatim; use it to reason.]\n${help.body.slice(0, 5000)}`
    : ''

  return `Answer the user's question directly. Reason about where they are in RFP Studio and what is possible today. Do not dump Help text — give a short, specific answer first, then optional next steps.

USER QUESTION:
${q}${helpSnippet}`
}

export function tryReasoningReply(input: {
  prompt: string
  pathname: string
  helpDocId: string | null
  rfp?: WorkspaceRfp | null
}): string | null {
  const q = input.prompt.toLowerCase().replace(/\s+/g, ' ').trim()
  const step = input.pathname.match(/\/workspace\/(\w+)/)?.[1]
  const help = helpArticleFromLocation(input.pathname, input.helpDocId)
  const helpId = help?.id
  const stage = input.rfp?.stage?.toLowerCase() ?? ''

  if (/submit|submission|send (to |)buyer|upload bid|portal|tender portal/.test(q)) {
    return answerSubmitQuestion(step, helpId, stage)
  }
  if (/approve|sign off|sign-off|ready/.test(q) && /can i|should i|when|how/.test(q)) {
    return answerApprovalQuestion(step, helpId, stage, input.rfp)
  }
  if (/go.?no.?go|assess|qualify/.test(q) && /\?|can i|should|what/.test(q)) {
    return `- ${FLOW}\n- On **Qualify**, use **Assess this RFP**, then record **Go**, **Go with partner**, or **No-Go** with a reason before you invest in answers.\n- A **No-Go** stops the bid; **Go** moves you into answering.`
  }
  if (/export|download|excel|matrix/.test(q) && /\?|can i|when|how/.test(q)) {
    return `- Buyer-facing download is **Step 4: Export & submit** after Review sign-off.\n- Use **Download** for the compliance matrix Excel when answers are approved and review is signed off.`
  }

  return null
}

function answerSubmitQuestion(
  step: string | undefined,
  helpId: string | undefined,
  stage: string,
): string {
  if (step === 'export' || helpId === 'export') {
    return `You are on **Export & submit**. You can prepare downloads here, but only mark **submitted** after the bid is actually on the buyer portal:\n- Download the buyer Excel / matrix\n- Complete your checklist\n- **Mark as submitted** and add the portal receipt number`
  }
  if (step === 'emails' || helpId === 'emails' || stage.includes('submit')) {
    return `If the bid is already on the portal, record outcome under **Emails & outcome**. If not submitted yet, go to **Export & submit** first.`
  }
  if (stage.includes('ready') && (step === 'export' || !step)) {
    return `Your RFP is **Ready** — open **Export & submit**, download the package, upload to the buyer, then **Mark as submitted**.`
  }
  return `Not yet — buyer **submission** happens in **Step 4: Export & submit**, after:\n1. **Qualify** — Go/No-Go decision\n2. **Answer** — every requirement **approved**\n3. **Review** — **Sign off & mark ready**\n\nYou are still on an earlier step (${helpId === 'qualify' || step === 'qualify' ? 'Qualify' : step ?? 'Help'}). Finish those first, then export and mark submitted when the portal upload is done.`
}

function answerApprovalQuestion(
  step: string | undefined,
  helpId: string | undefined,
  stage: string,
  rfp?: WorkspaceRfp | null,
): string | null {
  const approved = rfp?.stats?.approved ?? 0
  const total = rfp?.stats?.total ?? 0
  if (step === 'review' || helpId === 'review') {
    return `On **Review**, sign off only when quality checks are clear, **${approved}/${total}** approved, and deviations are ticked in the register. Then **Sign off & mark ready**.`
  }
  if (step === 'answer' || helpId === 'answer') {
    return `Approve each answer on the **Answer** step (**Approve** or bulk approve). Review sign-off comes after everything is approved (${approved}/${total} now).`
  }
  if (/ready|drafting|qualify/.test(stage)) {
    return `Approval is in two parts:\n- **Answer** step — approve each requirement (${approved}/${total} approved now)\n- **Review** step — management sign-off when checks pass`
  }
  return null
}

export function summarizeHelpArticleForExplain(article: HelpArticle): string {
  const body = article.body.replace(/\*\*/g, '').trim()
  const lines = body.split('\n').filter((l) => l.trim())
  const preview = lines.slice(0, 12).join('\n')
  const more = lines.length > 12 ? '\n…(open Help for the full article)' : ''
  return `${article.title}\n\n${preview}${more}`
}