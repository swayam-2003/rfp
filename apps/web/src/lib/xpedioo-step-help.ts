/** Plain-language coach copy when AI is unavailable (mirrors classic STEP_HELP). */
export const XPEDIOO_STEP_HELP: Record<string, string> = {
  home: `**Home** shows what needs you next and every RFP by stage.
- Drop an RFP file on the ingest card to start.
- Pipeline columns match Qualify → Drafting → Review → Ready → Submitted → Closed.
- Click a card to open its workspace.`,
  rfps: `**All RFPs** lists every bid with stage, progress, deadline and owner. Click **Workspace** to open it.`,
  knowledge: `**Knowledge hub** is everything approved answers can draw from.
- **Library**: approved Q&A from past RFPs.
- **Facts** and **Sources**: structured knowledge (expand as you grow the hub).
The better this is, the faster drafting becomes.`,
  assignments: `**Assignments** lists SME asks across RFPs. Create asks from the Answer step when you need a colleague.`,
  qualify: `**Step 1: Qualify.** Decide whether this bid is worth the effort.
- Check buyer and due date from ingest.
- Add Go/No-Go notes, then **Go** or **No Go**.`,
  answer: `**Step 2: Answer.** Draft and approve each requirement.
- **Draft with AI** on a requirement.
- **Save draft** then **Approve** when ready.
- **Ask an SME** when you need input.`,
  review: `**Step 3: Review & sign-off.** Approve all requirements, then **Sign off and mark Ready**.`,
  export: `**Step 4: Export & submit.** Download the compliance matrix (.xlsx) and **Mark submitted**.`,
  emails: `**Step 5: Emails & outcome.** Mark emails sent and record **Won** or **Lost**.`,
  help: 'You are in **Help**. **Show me on screen** is on workspace steps 1–5 and Knowledge hub; other topics use **Ask XpediOo about this**.',
}