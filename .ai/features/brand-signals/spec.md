# Brand signals — Spec

> Status: approved by the user on 2026-12-22.

In-repo part of Phase 1 of the [online positioning plan](../online-positioning/plan.md).

## Goal

Someone searching "CraftCV", or a search engine reading the site, can tell this CraftCV apart from its namesakes: an open-source CV builder by Andrea Falcon, with a public repository.

## Behavior

1. **Footer** — shows "Built by Andrea Falcon" linking to `https://andreafalcon.dev`, on every page that renders `Footer` (`/`, `/ats-score`, `/privacy`, `/cookies`, `/dashboard`, `/editor`).
2. **JSON-LD** — the app's `creator` Person gains `sameAs` with `https://github.com/falconandrea` and `https://www.linkedin.com/in/andrea-falcon-fullstack-developer`. The source repository `https://github.com/falconandrea/craftcv.online` is described as a `SoftwareSourceCode` node linked to the app.
3. **README** — the H1 is the formula, followed by one value sentence and the live link `https://craftcv.online`; the "In Active Development" status line is removed. The privacy note stays.
4. **Formula** — `CraftCV — open-source CV builder` is the home `<title>`, `og:title`, OG image alt text (both places), the home Markdown-for-Agents frontmatter title and the README H1.
5. **llms.txt** — the heading of `public/llms.txt` spells the name "CraftCV", not "Craft CV". The rest of the file stays.

## Boundaries

Not covered: demo GIF, badges, architecture diagram, "Why" section, CONTRIBUTING, release, FAQPage, GitHub repo settings, Bing, Lighthouse, Rich Results validation, case study, any other plan item.

Unchanged: landing H1 and hero badge, meta descriptions, per-page titles and the `%s | CraftCV` template, `siteName`, OG image visuals, the rest of `public/llms.txt`.

## Constraints

- Next.js 16 App Router, TypeScript strict; no new dependencies.
- Footer follows the existing retro style (mono, muted text, cyan hover) with the same contrast level (`text-zinc-400` or lighter).
- Twitter metadata keeps no title/description of its own (it falls back to Open Graph).
- `lib/markdown/drift.test.ts` invariants must keep passing.

## Edge cases

- `NEXT_PUBLIC_SITE_URL` override: app URL and `@id` values follow `SITE_URL`; author and repository URLs stay absolute and fixed.
- `/dashboard` and `/editor` have no `openGraph` of their own, so their `og:title` follows the new root value (both are `noindex`).
- `/ats-score`, `/privacy`, `/cookies` keep their own titles and `og:title`.

## Decisions

- **Exact formula in the title tag.** Tradeoff: the home title loses "AI" and "ATS". Accepted because the problem is brand disambiguation, the plan's baseline shows no non-brand ATS impressions, `/ats-score` keeps "ATS CV Check" in its title, and the home description keeps both terms.
- **Repo link as `SoftwareSourceCode` + `codeRepository` + `targetProduct`** (pointing to the app's `@id`). `codeRepository` and `targetProduct` belong to `SoftwareSourceCode`, not `SoftwareApplication`. `sameAs` on the app is valid too but would state that the repo page identifies the app itself.
- **One constant for the formula** in `lib/site.ts`, so the five code usages cannot drift.
- **JSON-LD moves out of `app/layout.tsx` into a `lib/` module** so it can be unit-tested; the layout still renders it.
- **Sitemap:** only the home `lastModified` is bumped (title and structured data change); a footer link is not a content change for the other routes.

## Observable acceptance criteria

- AC1: each page listed in Behavior 1 renders a link with text "Built by Andrea Falcon" and `href="https://andreafalcon.dev"`; the existing footer links remain.
- AC2: the served JSON-LD parses; `creator.sameAs` holds exactly the two profile URLs; a `SoftwareSourceCode` node has `codeRepository` equal to the repo URL and references the app; `SoftwareApplication` has no `codeRepository`; its existing fields are preserved.
- AC3: the served `/` has `<title>` and `og:title` equal to the formula; `GET /` with `Accept: text/markdown` returns it as frontmatter title; `/ats-score` still has `ATS CV Check — 16 Rule-Based Checks | CraftCV`.
- AC4: README meets Behavior 3 and contains no "In Active Development".
- AC5: the sitemap home `lastModified` is the implementation date; other entries are unchanged.
- AC7: `public/llms.txt` is headed "CraftCV" and contains no "Craft CV".
- AC6: `npm run check` and `npm run build` succeed.

## Residual assumptions

- README value sentence: "Build and tailor your CV for free, without an account: AI Optimize checks its suggestions against the career details you already entered, and 16 rule-based ATS checks show concrete gaps."
- Footer link sits in the bottom strip (CSS renders it uppercase), with `rel="author noopener"` and no `noreferrer`, so the portfolio analytics can see the referral.
- OG image keeps its current visuals: only its alt text changes.

## References

- Schema.org: `codeRepository`, `targetProduct` (domain `SoftwareSourceCode`). The schema.org pages could not be fetched while planning; `targetProduct` was checked against a generated model of the vocabulary ([SoftwareSourceCode.ts](https://app.unpkg.com/@openactive/models-ts@1.0.4/files/src/schema/SoftwareSourceCode.ts)). Domains rest otherwise on planner knowledge; validate with the Schema Markup Validator after deploy.
