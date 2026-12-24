# ATS check without the AI provider — Tasks

Spec: [spec.md](spec.md).

## T1 — Rule-based mode in the API

Status: done

- Test first in the route test (let the helper send extra fields and observe the stats mock): AC1, AC2, AC3, including no provider configured in rule-based mode.
- Add strict `mode` handling per spec, before PDF parsing; return the rule-based response before any keyword or evaluation step.
- Document `mode`, the response shape, counters and the shared quota in `docs/ATS_RULES.md` "API contract".

Affected: `app/api/ai/analyze-ats/route.ts`, `route.test.ts`, `docs/ATS_RULES.md`.
Verify: `npx vitest run app/api/ai/analyze-ats/route.test.ts`; `npm run typecheck`. Criteria: AC1–AC3.

## T2 — Choose, report, follow up

Status: done
Depends on: T1

- Test first at component level on `AtsScoreTool` with stubbed `fetch` (new seam file, same pattern as `components/editor/tldr-generator.test.ts`; stub `window.scrollTo`): AC4–AC9.
- Two actions in the dropzone; retained file and job description; rule-based panel, AI action and disclosure; report preserved across a failed follow-up; disabled buttons while in flight; mode-aware toast and overlay; `not_requested` analytics value.
- Do not show the truncation note or the unavailable warning for a rule-based report.

Affected: `components/ats/Dropzone.tsx`, `AtsScoreTool.tsx`, `ResultsDashboard.tsx`, `AtsScoreTool.test.ts` (new), `lib/analytics.ts`.
Verify: `npx vitest run components/ats lib/analytics.test.ts`; `npm run typecheck`. Run the `react-doctor` skill if available, otherwise report it as not run. Criteria: AC4–AC9.

## T3 — Public copy

Status: done
Depends on: T2 (same file, `AtsScoreTool.tsx`; wording must match the labels)

- Apply "Copy changes" from the spec, keeping each page and its Markdown representation aligned and the drift invariants intact.
- Set the sitemap `lastModified` of `/`, `/ats-score` and `/privacy` to the implementation date; leave `/cookies`.

Affected: the files listed under "Copy changes" except `docs/ATS_RULES.md`.
Verify: `npx vitest run lib/markdown lib/structured-data.test.ts lib/site.test.ts`; `grep -rniE "ATS (analysis|analyzer|review|features)" app components lib/markdown README.md` and read each hit against AC10. Criteria: AC10.

## T4 — Gate and progress

Status: open
Depends on: T1–T3

- Run `npm run check` once and report the real result. Report `npm run build` as not run or failing for network reasons, and the browser visual check as not done unless performed.
- Update `.ai/memory/progress.md` in place: the "Home mobile LCP" open item was released in PRs #28/#29 on 2026-12-23 (PageSpeed rerun still not done), so drop "pending review" there and in the release/branch lines that contradict it; in the review-proposals item, mark "ATS check without the AI provider" as implemented on `feat/ats-check-without-ai`, pending review.

Affected: `.ai/memory/progress.md`, this file (statuses).
Verify: command output. Criteria: AC11.
