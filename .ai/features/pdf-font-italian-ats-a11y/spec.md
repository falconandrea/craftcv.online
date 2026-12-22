# PDF font, Italian ATS rules, a11y polish

One PR, three independent fixes (bundling approved by the user).

## Goal

- A name such as "Łukasz Kovačič" must export and extract correctly.
- An Italian CV must be scored like its English equivalent (measured during planning: same CV, 93 EN vs 75 IT).
- Fix a doubled page title, unnamed icon controls, `<a><button>` nesting and low-contrast text (PageSpeed mobile a11y 91).

## Behavior

### 1. PDF font
- `cv-document.tsx` registers two jsDelivr Roboto URLs under the family `Helvetica`. They return 404 (checked in a browser on 2026-12-22), so the built-in WinAnsi Helvetica is used and non-WinAnsi letters are corrupted.
- Vendor Liberation Sans Regular and Bold TTF (v2.x, SIL OFL 1.1) with the licence file in `public/fonts/`, register them under a new family name, serve them same-origin. No CDN.
- The same registration serves download (`lib/pdf-generator.tsx`), preview (`pdf-preview-inner.tsx`) and Node tests.
- Coverage: Latin (incl. Extended and Romanian), Cyrillic, Greek. CJK stays blank; document it.
- Planning probe (7-entry sample): same line breaks and page count as Helvetica, `fi`/`ffi` extract intact, PDF about 5 KB to 25 KB.

### 2. Italian in `lib/ats-rules.ts`
Merged IT+EN vocabularies, no language detection.
- **Action verbs:** past participles (all gender/number forms) and first-person present, each optionally preceded by "ho". Tokenising must keep accented letters.
- **Homographs:** forms that are also nouns ("sviluppo", "supporto", "progetto", "controllo", "lancio") are weak when followed by di/del/dello/della/dell'/dei/degli/delle ("Sviluppo di...") or by a singular modifier ("Supporto tecnico ai...", "Controllo qualità dei..."), strong otherwise ("Sviluppo applicazioni...").
- **Metrics:** Italian units (e.g. utenti, clienti, applicazioni, sviluppatori, persone, progetti, anni, mesi, ore), "team|gruppo|squadra di N", "per cento", mila/milioni/miliardi, "N volte", raddoppiato/triplicato/dimezzato in gender/number forms.
- **Sections:** add "esperienze lavorative" and "istruzione e formazione" (its 13-character tail exceeds the 12 allowed after "istruzione"). Every `it` heading in `cv-document.tsx` must be handled; "Interessi" is not a scored group (nor is "Interests").
- **Dates:** full and abbreviated Italian months in `MONTH_INDEX`, `MONTH_ALT`, `extractDates` and `MONTH_WORD_RE` (date-only lines); open ends presente/attuale/attualmente/oggi/in corso; separators a/ad/al. Today "Settembre 2020 – Dicembre 2021" is not parsed and "Febbraio 2020" only matches by its `feb` prefix.
- **Skills:** `checkSkillsFormat` also ends the skills section at Italian headings, and at "Interessi"/"Interests".

### 3. Polish
- Dashboard title becomes `Dashboard` (the root template adds the brand).
- Accessible names: AppHeader menu button (with `aria-expanded`); Footer GitHub link; editor toolbar Editor/Preview toggle (with `aria-pressed`), JSON export, import, AI; AiOptimizePanel send; remove-link and remove-language buttons; skills add and remove buttons.
- The two `<Link><Button>` in `app/page.tsx` and the one in `AppHeader` become `Button asChild`, same look.
- Normal text on `/`, `/ats-score`, `/privacy`, `/cookies` and shared Header/Footer reaches 4.5:1 (today `zinc-500`/`zinc-600` on near-black).

## Boundaries
Non-goals: LCP/performance, Clarity masking, SEO content, navigation changes, Italian site UI, new font styles, scoring weights, dependency changes, CJK glyphs, editor-wide contrast.

## Constraints
- No new dependencies. TypeScript strict, no `any`. `cv-document.tsx` is in the client bundle: no Node-only imports.
- 16 checks, IDs, weights and English UI messages unchanged. English results must not regress.
- `docs/ATS_RULES.md`: replace the blanket "Custom fonts" ban (embedded fonts with a Unicode mapping are allowed) and follow its real-`pdf-parse`-fixture rule.
- `vitest.config.ts` includes only `*.test.ts`; do not change it.

## Edge cases
- Font fails to load (404, network, non-font response): export shows the existing "Failed to generate PDF" toast and downloads nothing; no silent fallback or corrupted file.
- Same failure in preview: the spinner ends and an error message is shown (today it only logs, leaving a blank or stale preview). A later successful render clears it.
- Characters outside coverage (CJK) do not make export fail.
- Mixed IT/EN CVs are scored with both vocabularies.
- Nominal openings ("Gestione di...", "Sviluppo di...") stay weak, like "Management of".

## Decisions
- Liberation Sans: metric-compatible with Helvetica/Arial, broad coverage, OFL.
- Same-origin files: the CDN dependency is what failed.
- New family name: avoids colliding with the built-in `Helvetica`.
- Merged vocabularies: no detection to get wrong.

## Observable acceptance criteria
- AC1 Rendering a CV containing Łukasz Kovačič, Romanian, Cyrillic, Greek, Italian accents and fi/ffi words, then extracting with `pdf-parse`, returns those strings intact.
- AC2 Both font files and the licence are in `public/fonts/`; the PDF code references no external font URL.
- AC3 With the font unavailable, export rejects and the toast appears; preview shows an error and no spinner.
- AC4 Equivalent IT and EN CVs, each with at least 2 closed job ranges in months whose names differ between languages, get the same `lintScore` and the same status for all 16 checks.
- AC5 A verbatim Italian `pdf-parse` fixture passes the suite; existing English tests pass.
- AC6 "Sviluppo di..." and "Gestione di..." are weak; "Ho sviluppato", "Sviluppate", "Sviluppo applicazioni" are strong.
- AC7 `/dashboard` title is `Dashboard | CraftCV`.
- AC8 The listed controls have accessible names and states; `/` has no button nested in a link.
- AC9 Lighthouse on a local build reports no contrast or link-name failures on the four indexable pages.
- AC10 `npm run check` and `npm run build` pass.

## Residual assumptions
- Nominal forms ("Gestione di...") stay weak (the user delegated this choice).
- The homograph rule above is new: without it "Sviluppo di..." counts as a first-person verb.
- Skills-form add/remove buttons are also icon-only and are included.
- Low-contrast grey text is raised to `zinc-400`; decorative elements are untouched.
- Preview error copy is in English.
- Italian "remoto/ibrido" (D08 work-preference warning) is not added.
- A single `tasks.md` is used (spec-and-tasks format), so `.ai/agents/issue-tracker.md`'s per-ticket files are not used.
