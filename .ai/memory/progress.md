# 📊 Progress Logic

> **Current Status**: MVP live at craftcv.online. Every spec-backlog feature has shipped. Latest release: PRs #28/#29 (home mobile LCP), released on 2026-12-23. Before it, PR #27 (brand signals #25, editor toolbar on small screens #26) was deployed the same day; served pages and editor layout checked in production, manual production checklist reported done by the user.
> **Last Update**: 2026-12-25

## Current Context
- **Phase**: [ATS check without the AI provider](../features/ats-check-without-ai/spec.md) implemented, pending review. [Brand signals](../features/brand-signals/spec.md) is released; the rest of Phase 1 is in the [positioning plan](../features/online-positioning/plan.md). New ideas stay research notes until the user selects them.
- **Branch**: `feat/ats-check-without-ai`. Fetch before comparing with `origin/main`.

## Open Items (unverified or pending)
- **AI Optimize promotions**: a one-line "add a promotion" request without title and bullets still varies between runs; it can propose no new role or drop another job, flagged as removed. The rest of finding F-10 was released in PR #35 and checked in production by the user on 2026-12-27.
- **PDF hyphenation and change summary** (2026-12-27): fixed on `fix/pdf-hyphenation-and-docs`, pending merge. Exports no longer split words at line ends, and the proposal summary no longer lists entries that only moved.
- **Home mobile LCP** (2026-12-23): 6.4 s on PageSpeed, performance 78; the measured element is the cookie banner text. Fix released in PRs #28/#29 (2026-12-23): the heading and intro no longer fade in, so the heading becomes the LCP element. PageSpeed rerun still not done. Numbers in the [positioning plan](../features/online-positioning/plan.md).
- **PDF text after accented letters**: when an accented letter ("È") is rendered before its base letter ("E") in the same page session, later exports show the base letter but lose it in the extracted text. It predates 2026-12-27 and a page reload clears it. Likely cause: glyphs cached without their code points in `@react-pdf`. Not started.
- **PDF font / a11y**: screen readers not verified. Greys using `text-white/30-40` in ATS results remain.
- **Live AI checks**:
  - Grounding gates for invented metrics and protected dates are unexercised: earlier manual refusals never reached the validator or UI gates.
  - The 5-scenario grounding E2E and the ATS hardening E2E are pending.
  - Prompt-audit live replay (`lib/ai/prompts/evaluation-cases.ts`), the full prompt-matrix comparison and the Anthropic live smoke/quality/latency check are pending credentials. No paid calls have been made.
- **TL;DR**: reasoning-token consumption on OpenRouter is unproven. Reasoning is disabled only for `deepseek/deepseek-v4.1-flash`.
- **External config**: GTM events, consent, Traefik forwarded headers and Clarity masking were verified on 2026-12-10. Remaining: mark `pdf_export` and `ats_analysis_completed` as key events in GA4 (Admin → Key events).
- **AI Coach Markdown**: visual check of a real reply in the chat is pending (shipped in PR #18).
- **Review 2026-12-11 proposals**: "duplicate per application" (not scheduled). "ATS check without the AI provider" is implemented on `feat/ats-check-without-ai`, pending review; `npm run build` and a browser visual check are not done. See [review](../../docs/review-2026-12-11.md#feature-da-valutare).

## Known Limits
- **Grounding**: a renamed company, institution or title with changed dates/year is flagged, not restored; project names and roles are not scanned for invented terms; verb recognition is heuristic. Entry matching ([spec](../features/grounding-entry-matching/spec.md)) has not been tried against a live model.
- **Optimize parsing**: it parses only when the stop reason is `stop` and the text is nonempty and not refused. Endpoints that omit completion metadata need an adapter.
- **Per-process state**: rate limits and the stats queue live in one process (single container). Multiple replicas would need a shared store.
- **Keyword matching**: keywords match on non-word-character boundaries, so "ASP.NET" no longer counts as ".NET" (since 2026-12-08).
- **Uploads**: Traefik has no body limit; `readFormDataLimited` caps the multipart stream in `analyze-ats` and `import-pdf`. In the PDF dialog the replace confirmation appears before file validation.
- **Dependencies**: `npm audit` and `npm audit --omit=dev` reported 0 on 2026-12-29 (`next` 16.5.3). Plain `npm audit fix` crashed with `edgesOut`; the lockfile was generated with `--legacy-peer-deps --package-lock-only`, `npm ci` needs no flag.
- **Clarity**: replays recorded before a deploy lose their CSS because Next.js hashes stylesheet names; expected.
- **React Doctor**: 59/100, with three pre-existing ATS warnings.

## Deliberate decisions
- Import over a non-empty draft asks for confirmation (`ReplaceDraftDialog`) but makes no backup copy, unlike the review's original closing criterion (restorable copy).
- No shared OpenAI env/client helper: the four callers differ in failure behaviour and client options.
- `GapReport` keeps its own 80/50 keyword bands instead of `SCORE_BANDS`.
- `/ats-score` has no FAQPage schema on purpose; its H1 waits for keyword research.
- `public/robots.txt` is static because the Next robots serializer drops `Content-Signal`.
- `server/deploy.sh` sets `chown -R 1001:1001 data` + `chmod 755` (verified on the VPS 2026-12-11: `drwxr-xr-x 1001 1001`).

## Suggested Next Actions (not yet prioritized by the user)
1. Mark the GA4 key events.
2. Run the pending live AI checks when credentials are available.
3. Visually check a real AI Coach reply with Markdown.

## Product Backlog (ideas, not scheduled)
- **Online positioning plan** (user-approved direction, 2026-12-08; Phase 1 started): brand disambiguation, README showcase, case study, ATS content pages, distribution. Plan and GSC baseline: [plan.md](../features/online-positioning/plan.md).
- **Stats dashboard** (user-approved idea, 2026-12-08, deferred):
  - Internal `/admin/stats` page protected by a token from `.env`, reading `data/stats.json`. Use: monitor AI token cost and grounding blocks without SSH.
  - Public counters (e.g. "CVs created" on the landing) only once the numbers are high enough to work as social proof (hundreds or more).

## Reference
- **GA4**: Cloud project `tonal-vector-411821`, property `properties/527709768` (craftcv.online, Europe/Rome). A read-only GA4 MCP is configured in Codex. Baseline through 2026-10-14: 101 active users, 103 sessions, zero key events.
- **`cv-test-openrouter.json`** (root): synthetic Italian CV for manual OpenRouter tests, also used by `lib/json-handler.test.ts`. Keep it.
- **Feature specs**: `.ai/features/<slug>/`.

## Releases (newest first; detail in the PR and its commits)
- **PR #20** (2026-12-11, verified 2026-12-11/12): [December 11 review](../../docs/review-2026-12-11.md) fixes 1–5 + cleanup. `next` 16.5.1, draft-replace confirmation, keyboard-accessible dashboard cards, stream upload cap, deploy permissions, unused calendar/`date-fns`/SVGs removed. `npm run check` (601 tests) and build passed.
- **PR #19** (2026-12-10, verified in production): upload `Content-Length` precheck, `canvas` dropped from runtime deps, optimize request typing, smell cleanup S1–S4. GTM v10 export matches the typed events.
- **PR #18** (2026-12-08): light Markdown in AI Coach replies (`lib/ai/chat-markdown.ts`), Node 24 deploy actions.
- **PR #17** (2026-12-08): code-review hardening (rate limits and input caps on optimize/import-pdf, stale-proposal diff review, one JSON parser, sanitized PDF import, atomic stats writes, content-free AI logs, optimize untrusted-data boundary, `app/page.tsx` as Server Component), plus the October work below.
- **2026-12-02** M4 global workflow migration: shared catalog and `spec-and-tasks`; historical plans and the local issue tracker preserved.
- **October 2026**: GA4 product events (10-15); AI Coach fact fidelity (10-12, tests in `lib/ai/grounding/__tests__/`); TL;DR diagnostics (10-12); manual OpenRouter verification passed (10-12); settings modal + `cvLanguage` import (10-11); maintenance (10-08); native Anthropic for Optimize (10-07, [AI_PROVIDERS.md](../../docs/AI_PROVIDERS.md)); optimize validation hardening + MIT LICENSE (10-07); public copy and landing positioning (10-07).
- **Earlier, undated**: entry TL;DR; [CV PDF contact polish](../features/cv-pdf-contact-polish/); [AI prompt audit](../features/ai-prompt-audit/prd-ai-prompt-audit.md) (findings in `docs/AI_PROMPTS.md`); [AI Coach project context](../features/ai-coach-project-context/prd-ai-coach-project-context.md); ATS pipeline hardening and GitHub link detection; SEO (server-rendered `/ats-score`, dynamic OG, per-route sitemap dates); Markdown for Agents (`proxy.ts`, `lib/markdown/`); Content Signals; agent context routing, lessons gardening, [career-ops assessment](../features/career-ops-research/research-career-ops.md).

## Shipped Earlier (MVP → spec backlog)
- **MVP and launch**: project setup and docs; foundation refactor; landing page; paginated live PDF preview; languages; custom section (default "Interests"); AI Optimize (chat, PII masking, `applyAiPatch`, diff modal); AI PDF import; `/dashboard` with the shared `AppHeader`; Editor Cyber Redesign (IDE-style toggle, permanent dark theme).
- **Ops and analytics**: GA4, Clarity and CookieYes via GTM; GSC, sitemap, privacy and cookie pages; anonymous stats counters on a Docker volume; production deploy (Node 22 for the DOMMatrix fix); Reddit launch posts.
- **agentkit-seo spec backlog**: P0-A ATS rules engine, P0-B JD keyword gap, P1-C Optimize grounding and P2-D structured career data are all done. Principle: determinism before AI. Cluster E (multi-platform export) is out of scope. Source: [research-agentkit-seo.md](../features/agentkit-seo-research/research-agentkit-seo.md).
