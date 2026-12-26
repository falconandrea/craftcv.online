# Architecture

CraftCV is a Next.js App Router application. The CV is edited and turned into a PDF in the browser. The server parses uploaded PDFs, calls the AI provider and runs the ATS checks. There is no database of user CVs.

## Data flow

```mermaid
flowchart TB
    subgraph browser["Browser"]
        editor["Editor forms"]
        store[("CV store<br/>Zustand + localStorage")]
        pdf["PDF preview and export"]
        mask["AI Coach client<br/>masks contact fields"]
        review["Review and apply"]
        atsui["ATS check page"]
    end

    subgraph server["Next.js server routes"]
        optimize["/api/ai/optimize"]
        grounding["Grounding checks<br/>validatePatch"]
        importpdf["/api/ai/import-pdf"]
        tldr["/api/ai/tldr"]
        ats["/api/ai/analyze-ats"]
        rules["Deterministic ATS rules"]
        gap["JD keyword gap"]
        statsapi["/api/stats/increment"]
        stats[("data/stats.json<br/>aggregate counters")]
    end

    provider["AI provider<br/>external"]

    editor <--> store
    store --> pdf
    store --> mask
    mask --> optimize
    optimize <--> provider
    optimize --> grounding
    grounding -->|"checked patch and report"| review
    review -->|"user applies"| store

    store -->|"one experience or project"| tldr
    tldr <--> provider
    tldr -->|"summary for the user to review"| editor

    editor -->|"PDF upload"| importpdf
    importpdf <--> provider
    importpdf -->|"extracted CV data"| store

    atsui -->|"PDF and optional job description"| ats
    ats --> rules
    ats --> gap
    gap <-->|"keyword extraction"| provider
    ats <-->|"review, if configured"| provider
    ats -->|"report"| atsui

    editor -->|"cv_created"| statsapi
    statsapi --> stats
    optimize --> stats
    importpdf --> stats
    ats --> stats
```

## The parts

### Browser

- **Editor and store.** Forms in `components/editor/` write to a single Zustand store ([`state/store.ts`](../state/store.ts)), persisted in `localStorage` under `cv-storage` with no application-level encryption.
- **PDF preview and export.** `@react-pdf/renderer` builds the document from the store, in the browser (`components/pdf/`, `components/preview/`).
- **AI Coach.** Before sending the CV, [`lib/ai-client.ts`](../lib/ai-client.ts) replaces the structured name, email, phone and profile links with placeholders ([`lib/pii-masker.ts`](../lib/pii-masker.ts)). Location, free text and chat messages are sent as written.
- **Review and apply.** A proposal changes the CV only when the user applies it. If it carries grounding flags, or the CV changed after it was generated, the quick apply button opens the diff first ([`components/ai/ChatMessage.tsx`](../components/ai/ChatMessage.tsx), [`AiDiffModal.tsx`](../components/ai/AiDiffModal.tsx)).

### Server routes

The four AI routes under `app/api/ai/` are rate limited in process memory. All of them use the OpenAI-compatible provider set in `AI_PROVIDER_*`; AI Optimize can use Anthropic instead (see [AI_PROVIDERS.md](AI_PROVIDERS.md)). Prompts are listed in [AI_PROMPTS.md](AI_PROMPTS.md).

- **`optimize`** sends the chat and a compact CV summary, plus full entries when the request needs them, to the model, parses the answer and validates any proposed patch.
- **`import-pdf`** extracts the text of an uploaded PDF, asks the model for structured data and drops malformed sections.
- **`tldr`** summarizes one experience or project and rejects output that is empty or over the length limit.
- **`analyze-ats`** runs the rules in [`lib/ats-rules.ts`](../lib/ats-rules.ts) on the PDF text and filename. With a job description it also asks the model for the posting's keywords, then matches them in code. The AI review is optional: if the provider is missing or fails, the route still returns the rule-based report. See [ATS_RULES.md](ATS_RULES.md).

Usage and token counters are written to `data/stats.json` ([`lib/stats.ts`](../lib/stats.ts)). The site also loads third-party analytics, described in the [README](../README.md#privacy-and-processing).

## Grounding checks

[`lib/ai/grounding/validate-patch.ts`](../lib/ai/grounding/validate-patch.ts) runs on the server after the model answers, for AI Optimize only.

| Check | What happens |
|---|---|
| An existing experience date or education year changes, in an entry that can be matched to the CV | The original value is restored and reported |
| A certification year changes (compared by position) | The year at that position is restored and reported |
| A non-empty summary, skills list, language list or custom section is blanked, or an experience or education location is removed | The blank value is discarded or the original restored |
| Experience or education entries cannot be matched safely to the CV | That section is dropped from the patch and reported |
| A skill, or a role, company or capitalized/technical term in the places covered below, looks new | Flagged for review, stays in the patch |
| A percentage, multiplier, user or request count, or duration has a number the CV did not have | Flagged; the user must tick a confirmation before applying |
| A bullet gains a passive opener such as "Responsible for" | Style warning |

If validation throws, the reply keeps the advice and offers no patch.

The checks are heuristics and do not verify career history. Known gaps:

- Entries match on company and role, then on company alone (education: institution and degree, then institution). If the model renames the company or institution, the entry can count as new: its changed dates or year stay in the patch without a protection flag.
- A date is protected only if the CV has one. With an empty end date (a current job), the model can add one without any flag.
- Terms and metrics are compared by position in the list. An experience entry appended by the model is not checked at all (company, role, dates, text), and neither is an added project.
- Project names and project roles are not scanned, nor are certifications, languages, education text or the custom section.
- Metrics are compared by number alone, so reusing a number already in the CV is not flagged. Units the pattern does not know, as in "12 people" or "500 customers", are not flagged either.
- Certification years are matched by position. If the model reorders certifications, a year can be put on the wrong one, and the report shows it as protected.

## How features are built

The current rule is that a non-trivial feature starts as a written spec and task list (not every past feature has one) in [`.ai/features/`](../.ai/features/). AI agents implement them under the rules in [`agents.md`](../agents.md); tests and review check the result.

Grounding is one example:

1. Spec: [PRD](../.ai/features/ai-grounding/prd-ai-grounding.md) and [tasks](../.ai/features/ai-grounding/tasks-ai-grounding.md).
2. Implementation: [`lib/ai/grounding/`](../lib/ai/grounding/), called from [`app/api/ai/optimize/route.ts`](../app/api/ai/optimize/route.ts).
3. Tests: [unit tests](../lib/ai/grounding/__tests__/validate-patch.test.ts), [false-positive regressions](../lib/ai/grounding/__tests__/false-positive-regressions.test.ts) and [route tests](../app/api/ai/optimize/optimize-route.test.ts).

The PRD's requirement FR-05 says that invented skills and tools are rejected from the patch. Its resolved question OQ-1 later settled on flagging them for the user, and that is what ships. The code and tests are authoritative for what runs.
