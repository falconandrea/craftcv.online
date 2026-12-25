# Grounding entry matching — Tasks

> Status: approved by the user on 2026-12-25.

Spec: [spec.md](spec.md). Each task is test-first; new tests go in `lib/ai/grounding/__tests__/`, existing ones are not edited.

## T1 — Certifications use the shared association (P1)

Status: done

- Associate certifications by identity and restore/report years from the matched entry only.
- Cover reorder, removal, insertion, renamed title, duplicate titles, reorder plus a real year change.

Affected: `lib/ai/grounding/validate-patch.ts`, new test file.
Verify: `npx vitest run lib/ai/grounding`. Criteria: AC1.

## T2 — Claim order between full and fallback matches (P0)

Status: done
Depends on: T1

- Apply Behavior 3 in all associated sections.
- Cover prepended and appended new role at the same company, and two fallback claimants.

Affected: same files.
Verify: `npx vitest run lib/ai/grounding`. Criteria: AC2.

## T3 — Flags for new, removed and filled-in values, with CHECK badge (P2, P3)

Status: done
Depends on: T2

- Behavior 5 (flag only), 6, 7, 8 and 9.
- Show the new categories as CHECK in the report panel and diff modal; exclude them from the unsupported-additions counter.

Affected: `validate-patch.ts`, `types.ts` (if a shared category helper is needed), `components/ai/ChatMessage.tsx`, `components/ai/AiDiffModal.tsx`, `app/api/ai/optimize/route.ts`, tests.
Verify: `npx vitest run lib/ai/grounding app/api/ai/optimize components/ai`. Criteria: AC2–AC5, AC7, AC8.

## T4 — Text, metrics and style follow the association (P4)

Status: done
Depends on: T3

- Associate projects; remove every by-position entry pairing from the invention, metric and style checks; scan unmatched entries.
- Cover added experience and project, inserted-first project, reordered unchanged lists.

Affected: `validate-patch.ts`, tests.
Verify: `npx vitest run lib/ai/grounding`. Criteria: AC5, AC6.

## T5 — Docs and done gate

Status: done
Depends on: T1–T4

- Update the docs per "Docs alignment with PR #31", checking first whether that PR has merged.
- Run `npm run check` once, then react-doctor for the UI change; record unexercised manual checks (live model, diff modal in a browser) as not verified.

Affected: `docs/AI_PROMPTS.md`, `docs/ARCHITECTURE.md` (conditional), `.ai/memory/progress.md`.
Verify: command results reported as they come out. Criteria: AC9.

Results: `npm run check` 888 tests passed; react-doctor (`--scope changed`) no issues; diff modal checked in Chrome at 1280 and 360 px with a stubbed response. PR #31 not merged, so `docs/ARCHITECTURE.md` is untouched. Not verified: live model, `next build`.
