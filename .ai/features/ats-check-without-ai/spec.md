# ATS check without the AI provider — Spec

> Status: approved to proceed by the user on 2026-12-25 without prior reading of the spec; assumptions to confirm at PR review.

Source: [December 11 review](../../../docs/review-2026-12-11.md#feature-da-valutare), item 2.

## Goal

On `/ats-score` a visitor can choose a rule-based check that sends nothing to an AI provider, even when one is configured, and can ask for the AI review afterwards. The interface states that the PDF is still uploaded to the server for text extraction.

## Behavior

1. **Two actions** — once a PDF is selected the upload form offers "Analyze CV with AI review" (primary, today's flow) and "Rule-based check only (no AI)" (secondary). Next to them: both upload the PDF to our server for text extraction; only the first sends content to the AI provider.
2. **Request** — `POST /api/ai/analyze-ats` accepts an optional multipart field `mode`. The only recognised value is `rules`. Without the field the route behaves as today.
3. **Rule-based response** — `{ aiRequested: false, deterministicChecks, lintScore }`. No `aiUnavailable`, AI score, component scores, feedback, `gapReport` or `textTruncated`. Neither keyword extraction nor the AI evaluation runs, even if `jobDescription` is posted.
4. **Rule-based report** — shows a neutral "AI review not requested" panel instead of the yellow "AI evaluation unavailable" warning, the usual checks and lint score, and a "Run AI review on this file" action.
5. **Disclosure next to that action** — the PDF is uploaded again; up to 15,000 characters of unmasked extracted text are sent to the configured AI provider; a job description, if entered, is sent too, for keyword extraction and review. If one was entered, the panel also says it was neither sent nor used so far.
6. **Follow-up** — the action sends the same file and job description without `mode`. The report stays on screen until a successful response replaces it.
7. **Memory** — file and job description live only in React state and are dropped on "Test Another PDF" or page reload. Nothing is written to browser storage.
8. **Messages** — the success toast for the rule-based check says no AI provider was contacted; the loading overlay does not mention keyword matching in that mode.

## Boundaries

Not covered: remembering the chosen mode, running the rules in the browser, a separate route, changes to the 16 rules, scoring, prompts or AI retry policy, keyword gap without AI, rate-limit values, new stats counters, GTM/GA4 configuration, other AI features.

## Constraints

- Next.js 16 App Router, TypeScript strict, no `any`; no new dependencies.
- Additive API change only.
- UI follows [FRONTEND_GUIDELINES.md](../../context/FRONTEND_GUIDELINES.md) and the existing retro style; text contrast `text-white/60` or higher for the new copy.
- Tests use Vitest; component tests are `*.test.ts` with `// @vitest-environment jsdom`, `React.createElement` and Testing Library.

## Edge cases

- `mode` empty, unknown (`ai`, `full`, `RULES`), a file, or repeated: 400, with zero provider calls and no counters incremented. Never treated as "no mode".
- Rule-based check with no provider configured: same response as with one, and no "provider not configured" warning.
- Invalid, oversized, empty or image-only PDF: same errors in both modes.
- Follow-up fails (429, 4xx/5xx, network, non-JSON body): error toast, rule-based report and action stay.
- Follow-up answers 200 with `aiUnavailable: true`: the response replaces the report (same checks, plus the keyword gap report if extraction worked), the existing warning appears and the action stays for a retry.
- While a request is in flight the report's buttons are disabled, so it cannot be sent twice or reset under the request.
- A server that ignores `mode` (rollback, older image) returns no `aiRequested: false`, so the UI shows a normal result and never claims that AI was skipped.

## Decisions

- **Same route, `mode=rules`, strict parsing** — an unrecognised value must not lead to data being sent to the provider.
- **`aiRequested: false` only in rule-based responses** — three states stay distinct and the existing response does not change.
- **The client does not post the job description in rule-based mode** — it would not be used, so it is not sent; the server ignores it anyway.
- **One shared rate-limit bucket, 10 per 10 minutes** — the check stays before the body is read and also bounds upload and PDF-parsing cost; check plus AI review costs 2, leaving 5 such journeys per window. A separate bucket would need the body read before limiting.
- **Stats** — rule-based requests increment `ats_lint_checks` only; `ats_tests` keeps counting completed requests for the full analysis; `jd_analyze` is untouched. The difference between the two shows how many rule-only checks ran. A follow-up counts again in both.
- **Analytics** — same `ats_analysis_completed` event; `ai_status` gains `not_requested`; `job_description_used` is `false` for a rule-based check. Existing names and values are unchanged, so current GTM triggers keep working. A follow-up emits a second event.
- **AI stays the primary button** — the default flow does not change; the rule-based check is an explicit choice.

## Copy changes

Change: `components/ats/AtsScoreTool.tsx` (disclaimer), `components/ats/AtsScoreContent.tsx` ("How the ATS check works", job-description and "What happens to my PDF?" answers), `app/ats-score/page.tsx` (hero sentence), `app/page.tsx` (the privacy section says the ATS analyzer sends content to a provider), `app/privacy/page.tsx` (ATS and job-description bullets, last-updated date), `lib/markdown/agent-content.ts` (home, privacy, ats-score), `lib/structured-data.ts` (app description), `README.md`, `docs/ATS_RULES.md` ("API contract"), `app/sitemap.ts` (`/`, `/ats-score`, `/privacy`).

Checked, unchanged: `public/llms.txt` (only says content is processed on the server, still true), `.ai/context/API_CONTRACTS.md` (does not document this route; `docs/ATS_RULES.md` owns it), `app/ats-score/layout.tsx` metadata (describes the full flow, still true), `docs/ARCHITECTURE.md`, `/cookies`.

## Observable acceptance criteria

- AC1: provider configured, `mode=rules` with a job description: 200, `aiRequested: false`, 16 checks and a lint score, none of the AI or gap fields, zero provider calls, only `ats_lint_checks` incremented.
- AC2: each invalid `mode` form returns 400 with zero provider calls and no counter.
- AC3: without `mode`, provider calls, response fields and counters are as before; existing route tests pass unmodified.
- AC4: choosing the rule-based action posts `mode=rules` without `jobDescription`; the report has no unavailable warning and offers the AI review with the disclosure of Behavior 5.
- AC5: choosing the AI action posts no `mode`.
- AC6: the follow-up posts the same file and job description without `mode`; on success the AI report is shown.
- AC7: after a failed follow-up the rule-based report and the action are still there; after a 200 with `aiUnavailable: true` the checks and warning are shown and the action remains.
- AC8: "Test Another PDF" returns to an empty form.
- AC9: analytics carries `ai_status: "not_requested"` and `job_description_used: false` for a rule-based check.
- AC10: no listed public text states that running an ATS check always sends content to an AI provider; the upload form and privacy page say the PDF is uploaded to the server in both modes; drift tests pass.
- AC11: `npm run check` passes.

## Residual assumptions

- Button labels and panel wording are as proposed here; English only, like the rest of the page.
- AI review remains the primary, visually dominant action.
- The shared 10-per-10-minutes quota is acceptable, including for visitors behind a shared IP.
- `ats_tests` should not count rule-only checks.
- GTM forwards a new `ai_status` value without changes, and counting check plus follow-up as two events is acceptable for the key event. Not verifiable from the repository.
- Retry after an unavailable AI review is offered only on the follow-up path; a first-time AI analysis that fails behaves as today.
- The privacy page's last-updated date moves to the implementation date.
- `npm run build` cannot run here (`fonts.googleapis.com` is blocked); it and a browser visual check remain to be done elsewhere.
