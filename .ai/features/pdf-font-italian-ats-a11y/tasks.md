# Tasks: PDF font, Italian ATS rules, a11y polish

Spec: [spec.md](spec.md). Order: T1, then T2; T3 after T1 (Italian fixture must use the final font); T4 is independent; T5 last.

## T1. Embed Liberation Sans in the PDF
Status: done [x]
- Add Regular and Bold TTF (v2.x) plus the OFL licence to `public/fonts/` (`fonts-liberation` 2.1.5 is a possible source). Register them under a new family; remove the CDN registration and update the header comment.
- Font source resolves in the browser and in Node tests.
- Add a render-and-extract regression test (`*.test.ts`) covering AC1.
- Refresh `lib/__fixtures__/craftcv-export.txt` from a real render if output differs; do not hand-edit.
- Amend `docs/ATS_RULES.md` (font rule, CJK limit). Fix font statements in `docs/PROJECT.md` and `docs/ROADMAP.md` only where they would now be wrong.
- Covers: AC1, AC2. Areas: `components/pdf/cv-document.tsx`, `public/fonts/`, `lib/*.test.ts`, `docs/`.
- Verify: `npx vitest run` on the new test and `lib/ats-rules.pdf-export.test.ts`.

## T2. Surface font-load failures (after T1)
Status: done [x]
- Check how `@react-pdf/renderer` behaves on a failed font load (installed source), then guarantee export rejects and no file downloads.
- Preview shows an error instead of blank/stale output and recovers on a later successful render. Note whether retry works without a page reload.
- Covers: AC3. Areas: `lib/pdf-generator.tsx`, `components/preview/pdf-preview-inner.tsx`, possibly `cv-document.tsx`.
- Verify: targeted test of the export rejection; preview state checked in a browser (report as not run if impossible).

## T3. Italian support in the lint rules (after T1)
Status: done [x]
- Extend action verbs, metrics, section aliases, date parsing and date-only lines, and skills terminators as in spec §2.
- Add equivalent IT and EN CV fixtures with a parity test, a verbatim Italian `pdf-parse` fixture rendered by `cv-document.tsx`, and unit tests for homographs, "ho", accents, Italian ranges and open ends.
- Update `docs/ATS_RULES.md` where it describes the changed rules and fixtures.
- Covers: AC4, AC5, AC6. Areas: `lib/ats-rules.ts`, its tests, `lib/__fixtures__/`, `docs/ATS_RULES.md`.
- Verify: `npx vitest run lib/ats-rules`.

## T4. Title, accessible names, nesting, contrast
Status: done [x]
- Apply spec §3. Load the UI guidance that `agents.md` routes to; keep the visual design.
- Covers: AC7, AC8, AC9. Areas: `app/dashboard/layout.tsx`, `app/page.tsx`, `app/editor/page.tsx`, `app/privacy/page.tsx`, `app/cookies/page.tsx`, `components/layout/`, `components/ai/AiOptimizePanel.tsx`, `components/editor/{personal-info,languages,skills}-form.tsx`; `components/ats/` if Lighthouse flags it.
- Verify: `npm run typecheck` and `npm run lint`; keyboard/name check in a browser.

## T5. Final verification and progress (after T1–T4)
Status: done [x] (`npm run build` only with the Google UI font stubbed: host unreachable)
- Run `npm run check` and `npm run build`; report real results and test counts.
- Browser: real download and preview with non-Latin names, and with the font blocked. Lighthouse mobile a11y on the four pages of a local build. React Doctor per `agents.md`. Report each impossible check as not run.
- Update `.ai/memory/progress.md`; mark finished tasks here.
- Covers: AC3, AC9, AC10.
