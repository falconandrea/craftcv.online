# Brand signals — Tasks

Spec: [spec.md](spec.md).

## T1 — One formula for title and Open Graph

Status: open

- Add the formula constant to `lib/site.ts`; use it for the root title, root `og:title`, both OG image alt texts and the home Markdown frontmatter title.
- Bump only the home `lastModified` in `app/sitemap.ts` to the implementation date.
- Test first: the constant equals `CraftCV — open-source CV builder`, `OG_IMAGE.alt` uses it, and the home Markdown body carries it as `title`.

Affected: `lib/site.ts`, `lib/site.test.ts` (new), `app/layout.tsx`, `app/opengraph-image.tsx`, `lib/markdown/agent-content.ts`, `app/sitemap.ts`.
Verify: `npx vitest run lib/site.test.ts lib/markdown/drift.test.ts`. Criteria: AC3, AC5.

## T2 — JSON-LD author profiles and source repository

Status: open
Depends on: T1 (same file, `app/layout.tsx`)

- Move the JSON-LD into a `lib/` module and add the Person `sameAs` and the `SoftwareSourceCode` node, preserving existing fields.
- Test first: AC2 assertions on the exported object.

Affected: `lib/structured-data.ts` (new), `lib/structured-data.test.ts` (new), `app/layout.tsx`.
Verify: `npx vitest run lib/structured-data.test.ts`. Criteria: AC2.

## T3 — Footer author link

Status: open

- Add the "Built by Andrea Falcon" link per spec, keeping existing footer links and working on mobile widths.

Affected: `components/layout/Footer.tsx`.
Verify: `npm run typecheck`; rendered link checked in T5. Criteria: AC1.

## T4 — README top and llms.txt name

Status: open

- Apply Behavior 3; leave the rest of the README as is.
- Spell the name "CraftCV" in the heading of `public/llms.txt`.

Affected: `README.md`, `public/llms.txt`.
Verify: read the first lines; `grep -c "In Active Development" README.md` returns 0; `grep -c "Craft CV" public/llms.txt` returns 0. Criteria: AC4, AC7.

## T5 — Gate and served-output check

Status: open
Depends on: T1–T4

- Run `npm run check` once, then `npm run build`.
- With `npm start`, check the served output: `curl` of `/` (title, `og:title`, JSON-LD, footer link), `/` with `Accept: text/markdown`, `/ats-score` (own title, footer link), `/sitemap.xml`. `/dashboard` and `/editor` footers: browser check, or report as not verified.
- Update `.ai/memory/progress.md`; in `plan.md` tick only the JSON-LD and footer items (formula and README items stay open: repo description, profiles and demo GIF remain).

Affected: `.ai/memory/progress.md`, `.ai/features/online-positioning/plan.md`.
Verify: command results reported as they come out. Criteria: AC1–AC7.
