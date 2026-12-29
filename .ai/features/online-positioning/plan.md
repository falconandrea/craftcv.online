# Online Positioning Plan (portfolio project)

> **Status**: approved direction, Phase 1 started. Created 2026-12-08 from a plan drafted in a web chat, corrected against the repository and Search Console data.
> **Supersedes**: the launch sections of `.ai/context/LAUNCH_STRATEGY.md` (tracking setup and the first Reddit posts are already done).

## Goal

CraftCV is a portfolio project. Anyone who searches "CraftCV" or arrives from Andrea's profile must find the site, the repo and a case study that shows how he works. Mass traffic on "resume builder" is a non-goal: Resume.io, FlowCV, Kickresume and others own that market.

## Baseline (GSC, 2026-09-08 → 2026-12-05)

| Query | Impressions | Clicks | Avg. position |
|---|---|---|---|
| craft cv | 649 | 8 | 10.1 |
| craftcv | 223 | 1 | 8.8 |
| craftcv login + craft cv login | 148 | 1 | ~5.5 |
| non-brand ATS queries | 0 | 0 | — |

Site totals for the window: 18 clicks, 1,284 impressions.

- The site is indexed but ranks at the bottom of page one, below namesakes (craft-cv.com, CraftedCV.io, CraftmyCV, a "CraftCV" HTML template).
- The "login" queries come from people looking for a namesake with accounts: disambiguation is the first problem.
- No non-brand query reaches the site yet.

Already in place: `SoftwareApplication` JSON-LD with `creator` (`lib/structured-data.ts`), `app/sitemap.ts` with real per-route dates, static `public/robots.txt`, GSC domain property, dynamic OG image, GA4.

## Success criteria (by 2027-03)

- "craft cv" and "craftcv" average position in the top 3 (from ~9–10).
- First non-brand impressions on ATS queries in GSC.
- README works as a 30-second showcase; at least 3 backlinks from developer directories or communities.
- Case study published on andreafalcon.dev and linked from LinkedIn and the CV.

## Phase 1 — Brand signals and repo showcase (~1 week)

Site (small, 1–2 evenings):
- [x] Extend the existing JSON-LD: `sameAs` on the Person (GitHub, LinkedIn), link the repo (`SoftwareSourceCode` / `codeRepository` or `sameAs`).
- [x] Use one formula everywhere: "CraftCV — open-source CV builder" in title, OG, README, repo description and profiles.
- [x] Footer: "Built by Andrea Falcon" linking to the portfolio (today it links GitHub only).
- [x] Add the site to Bing Webmaster Tools (import from GSC).
- [x] Mobile Lighthouse/PageSpeed run (home, 2026-12-23, lab data; no field data yet): performance 78, accessibility 100, best practices 100, SEO 100. FCP 1.1 s, LCP 6.4 s, TBT 50 ms, CLS 0, Speed Index 1.6 s. LCP element: cookie banner text. After PR #28, same day: 100 in all four categories, FCP 1.1 s, LCP 1.1 s, TBT 20 ms, CLS 0.013, Speed Index 2.1 s.
- [x] Validate with Rich Results Test and Schema Markup Validator.
- [ ] Decide on FAQPage for `/ats-score`: `progress.md` records "no FAQPage schema on purpose". Keep that unless there is a new reason; do not expect rich results either way.

Repo:
- [ ] README: one value sentence on top, a 15–20 s demo GIF, live link; drop "In Active Development". Demo GIF open.
- [x] "Why" section: AI inventing CV metrics, and how grounding prevents it.
- [x] Expand `docs/ARCHITECTURE.md` with a Mermaid diagram (browser editor, optional AI call, grounding checks, deterministic ATS rules) and the spec-driven, AI-assisted workflow with one real spec → implementation example.
- [ ] Repo topics and website field are set (2026-12-23); social preview image to check.
- [ ] Essential badges (license, CI, deploy), short `CONTRIBUTING.md`, 2–3 real `good first issue`s. License and build/deploy badges and `CONTRIBUTING.md` done; issues open.
- [ ] Tagged release with a changelog. `CHANGELOG.md` done; tag and release open.

## Phase 2 — Case study and portfolio (outside this repo, ~1 week)

- [ ] Case study on andreafalcon.dev: problem, constraints (privacy, no accounts, AI that does not invent), technical decisions, what did not work, measured results from the baseline above. Real numbers only; omit missing data.
- [ ] Reciprocal links: case study → site and repo; site footer → case study.
- [ ] LinkedIn post about one precise technical decision; project in Featured.
- [ ] CV entry; update `04_PROJECTS.md` in the career-knowledge repo.

## Phase 3 — ATS content pages (2–3 weeks)

One source of truth for code and content, built on `lib/ats-rules.ts` and `docs/ATS_RULES.md`.

- [ ] Add content metadata to the rules (title, why it matters, bad and good example).
- [ ] 5–6 static pages under `/ats-checks/[topic]` that group related rules (contacts, bullet quality, structure, PDF extraction, keywords…), not 16 thin one-rule pages. Own title, description and OG each.
- [ ] Index page `/ats-checks`, linked from home and `/ats-score`; the `/ats-score` report links each failed rule to its page.
- [ ] 2 "problem" pages on real queries (e.g. "why ATS can't read my PDF CV", "ATS keyword gap check").
- [ ] Optional: one honest comparison page ("Reactive Resume alternative") with a table of where CraftCV differs and where it does not.
- [ ] Add every new page to `app/sitemap.ts`.

Every page is written by hand or reviewed in depth. Unchecked AI-generated pages would contradict the "grounded" positioning.

## Phase 4 — Distribution and backlinks (after Phases 1 and 3)

| Channel | Action | Note |
|---|---|---|
| AlternativeTo | Listing as an alternative to Reactive Resume and FlowCV | Open-source license up front |
| GitHub "awesome" lists | PRs to resume/job-search/Next.js lists | One factual line |
| Show HN | Technical post on AI grounding and deterministic rules | Tue–Thu US morning; stay to answer |
| dev.to / Hashnode | Article reusing the case study | Canonical to the own blog |
| Product Hunt | Optional, last | Low return without a community |

Reddit launch posts already went out (see `progress.md`). Log each release (date, link, GA4 referral, stars) in this file.

## Optional — Italian version

Only after Phase 4 and a GSC review around 2027-03. Italian queries such as "controllo CV ATS" have less competition; `next-intl` with correct hreflang is a skill worth showing. Real cost: maintaining two languages. Start with home, `/ats-score` and the ATS pages.

## Do not

- Buy backlinks or list on spammy "AI tools" directories.
- Bulk-generate generic CV articles.
- Rename the project: Phase 1 disambiguation is enough for a portfolio project.
- Chase "resume builder" or "CV maker" as primary keywords.

## Leftovers from the earlier SEO review (moved from root `to.md`, 2026-12-09)

Open items the phases above do not already cover. Brand SERP, keyword research, GSC baseline, README and distribution live in the phases; GTM event wiring lives in progress.md under external config.

- [ ] About/author page (bio, GitHub and profile links, `Person` schema) for E-E-A-T on a new domain.
- [ ] `/cv-templates`: build only if several real, comparable templates exist; otherwise skip.
- [ ] Sitemap: consider dropping `/privacy` and `/cookies`.
- [ ] Content-Security-Policy (nonce vs hash vs `unsafe-inline`, given GTM's inline script); then replace `X-Frame-Options` with `frame-ancestors`.
- [ ] `aggregateRating` in the `SoftwareApplication` JSON-LD only once real ratings exist. Never fabricate.

Decided: GTM stays runtime-read with `force-dynamic` (option A, 2026-08-11); revisit static prerender only if traffic grows or a cache goes in front. The canonical ATS URL is `/ats-score`; no `/ats-checker`.
