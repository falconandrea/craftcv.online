# 📊 Progress Logic

> **Current Status**: MVP live at craftcv.online. Every spec-backlog feature has shipped, plus the prompt audit, native Anthropic for Optimize, GA4 product events, the 2026-12-08 code-review hardening (PR #18) and the 2026-12-09 cleanup release (PR #19), both live on `main`.
> **Last Update**: 2026-12-12

## Current Context
- **Phase**: maintenance and hardening. No feature is in progress. New ideas stay research notes until the user selects them.
- **Branch**: `develop`, in sync with `origin/main`.

## Open Items (unverified or pending)
- The [December 11 project review](../../docs/review-2026-12-11.md) tracks security fixes, draft protection, cleanup candidates and two proposed features. All five items and the cleanup shipped to production (PR #20) and were verified on 2026-12-11/12: `data/` is `drwxr-xr-x 1001 1001`, stats increment and survive a container restart, PDF import works, and the browser checks (replace confirmations, keyboard focus, dates, PDF preview, `?ai=open`) passed. Traefik has no body limit, so `readFormDataLimited` caps the multipart stream in the analyze-ats and import-pdf routes; `server/deploy.sh` uses `chown -R 1001:1001 data` and `chmod 755` instead of `chmod 777`. Known limit: in the PDF dialog the replace confirmation appears before file validation.
- **Live AI checks**:
  - Grounding gates for invented metrics and protected dates are unexercised: earlier manual refusals never reached the validator or UI gates.
  - The 5-scenario grounding E2E and the ATS hardening E2E are pending.
  - Prompt-audit live replay (`lib/ai/prompts/evaluation-cases.ts`), the full prompt-matrix comparison and the Anthropic live smoke/quality/latency check are pending credentials. No paid calls have been made.
- **TL;DR**: reasoning-token consumption on OpenRouter is unproven. Reasoning is disabled only for `deepseek/deepseek-v4.1-flash`.
- **External config**: GTM events, consent, Traefik forwarded headers and Clarity masking were verified on 2026-12-10. Remaining: mark `pdf_export` and `ats_analysis_completed` as key events in GA4 (Admin → Key events).

## Known Limits
- **Grounding**: certification years use index matching, fully renamed entries cannot be associated, and verb recognition is heuristic.
- **Optimize parsing**: it parses only when the stop reason is `stop` and the text is nonempty and not refused. Endpoints that omit completion metadata need an adapter.
- **Per-process state**: rate limits and the stats queue live in one process (single container). Multiple replicas would need a shared store.
- **Keyword matching**: keywords match on non-word-character boundaries, so "ASP.NET" no longer counts as ".NET" (since 2026-12-08).
- **React Doctor**: 59/100, with three pre-existing ATS warnings.

## Deferred Cleanup (conscious)
- A shared OpenAI env/client helper (skipped: the four callers differ in failure behaviour and client options).

## Suggested Next Actions (not yet prioritized by the user)
1. Mark the GA4 key events.
2. Run the pending live AI checks when credentials are available.

## Product Backlog (ideas, not scheduled)
- **Online positioning plan** (user-approved direction, 2026-12-08, not started): brand disambiguation, README showcase, case study, ATS content pages, distribution. Plan and GSC baseline: [plan.md](../features/online-positioning/plan.md).
- **Stats dashboard** (user-approved idea, 2026-12-08, deferred):
  - Internal `/admin/stats` page protected by a token from `.env`, reading `data/stats.json`. Use: monitor AI token cost and grounding blocks without SSH.
  - Public counters (e.g. "CVs created" on the landing) only once the numbers are high enough to work as social proof (hundreds or more).

## Reference
- **GA4**: Cloud project `tonal-vector-411821`, property `properties/527709768` (craftcv.online, Europe/Rome). A read-only GA4 MCP is configured in Codex. Baseline through 2026-10-14: 101 active users, 103 sessions, zero key events.
- **`cv-test-openrouter.json`** (root): synthetic Italian CV for manual OpenRouter tests, also used by `lib/json-handler.test.ts`. Keep it.
- **Feature specs**: `.ai/features/<slug>/`.

## Recent Achievements (newest first)
- [x] **2026-12-11 Review fixes 1, 2, 4 + cleanup** (uncommitted): `next` and `eslint-config-next` pinned to 16.5.1 (`npm audit --omit=dev` reports 0; remaining advisories are dev-only, mostly under `vitest`). Imports from the dashboard and the editor (JSON and PDF dialog) now ask for confirmation through `ReplaceDraftDialog` when `hasDraftContent` finds a non-empty draft; no backup copy is made. Dashboard cards are a `Link` and two `button`s. Removed `components/ui/calendar.tsx`, `react-day-picker`, `date-fns` and five unused `public` SVGs. The new `eslint-plugin-react-hooks` 7.1.1 flagged two effects, rewritten without setState in the effect body (`pdf-preview-inner.tsx`, `?ai=open` via `useSearchParams` in `editor/page.tsx`). `npm run check` (601 tests) and `npm run build` pass.
- [x] **2026-12-10 Release PR #19 verified in production**: Build and Deploy green; manual UI checks, import/ATS flows, 5 MB limit and AI Coach pass. GTM v10 export matches the typed events (one trigger and one consent-gated GA4 tag each); Traefik and Clarity checked. Clarity replays recorded before a deploy lose their CSS because Next.js hashes stylesheet names; this is expected.
- [x] **2026-12-09 Optimize types + verified-facts cleanup** (PR #19, live): `optimize/route.ts` validates `messages` from `unknown` through `isChatMessageList` and types its grounding locals; `verified-facts.ts` shares one `extractNumericFacts` helper. `app/ats-score/error.tsx` was reviewed and needs no change.
- [x] **2026-12-09 Upload limits + canvas removal** (PR #19, live):
  - `analyze-ats` and `import-pdf` reject a declared `Content-Length` above `MAX_UPLOAD_BODY_BYTES` with 413 before `formData()` buffers the body (`lib/upload-limit.ts`). Chunked bodies without the header still fall back to the per-file check. `import-pdf` now uses `MAX_PDF_BYTES` and answers 413 instead of 400.
  - `canvas` removed from `dependencies`; it stays only as jsdom's optional dev peer. PDF parsing uses `@napi-rs/canvas`. The Docker build passed in the production deploy.
- [x] **2026-12-09 Smell cleanup S1–S4** (PR #19, live): S2 named the ATS thresholds that also appear in messages (bullet word bounds, phone digit bounds, file-name display length). shared `DATE_BOUND`/`RANGE_SEP` fragments and a precompiled `DANGLING_RANGE_RE` in `lib/ats-rules.ts`; `rate-limit.ts` stores plain timestamp arrays instead of a single-field `Bucket`; `ResultsDashboard` derives score color and AI message from one `SCORE_BANDS` table. `GapReport` keeps its own 80/50 keyword bands on purpose.
- [x] **2026-12-08 Chat Markdown + CI actions**:
  - AI Coach replies render light Markdown (bold, italics, inline code, headings, bold-only title lines, lists) through a dependency-free parser that builds React elements only (`lib/ai/chat-markdown.ts`, `components/ai/ChatMarkdown.tsx`). User messages stay verbatim.
  - Deploy workflow moved to the Node 24 action majors: `checkout@v7`, `setup-buildx@v4`, `login@v4`, `build-push@v7`.
  - The first deploy on the new actions succeeded (PR #18 run, 2026-12-08). Pending: visual check of a real reply in the chat.
- [x] **2026-12-08 Code-review hardening**:
  - rate limits on optimize (30/10 min) and import-pdf (10/10 min), plus optimize input caps (413) and `cvData` validation (400);
  - stale AI proposals force diff review (`lib/ai/patch-staleness.ts`);
  - C++/C#/.NET keyword matching;
  - one balanced-brace JSON parser (`parseJsonObject`);
  - sanitized PDF import, applied through one shared helper that now includes `customSection`;
  - `PDFParse.destroy()`;
  - serialized, atomic stats writes;
  - `/api/stats/increment` accepts only `cv_created`;
  - dead `/api/ai/jd-analyze` route removed;
  - content-free AI logs;
  - optimize prompt untrusted-data boundary;
  - `app/page.tsx` is now a Server Component.
- [x] **2026-12-02 M4 global workflow migration**: adopted the shared catalog and `spec-and-tasks`. 44 managed links moved to a private backup. Historical plans and the local issue tracker are preserved.
- [x] **2026-10-15 GA4 product events**: typed, content-free data-layer events (editor, imports, ATS, AI responses and applies, PDF export). `editor_started` is deduplicated per tab and emitted only on real changes. An unchanged TL;DR apply emits nothing.
- [x] **2026-10-12 AI Coach fact fidelity**: fewer grounding false positives; one-to-one date/location association; unsafe ambiguity discards the section with retry guidance. Tests: `lib/ai/grounding/__tests__/`.
- [x] **2026-10-12 TL;DR diagnostics**: privacy-safe rejection categories, 2000-token budget, `length` rejected, at most 200 chars / 30 words, no retries.
- [x] **2026-10-12 Manual OpenRouter verification**: Italian whole-CV review, summary edit, PDF, TL;DR, edited-proposal apply and stale-proposal invalidation all passed.
- [x] **2026-10-11 Settings modal + cvLanguage import**: the top-bar modal keeps a draft that only Save commits. `cvLanguage` is restored on JSON/PDF import only when it is "it" or "en". First jsdom component test and a Playwright E2E.
- [x] **2026-10-08 Maintenance**:
  - Contact email is now `andrea@craftcv.online`.
  - Optimize rejects malformed or non-user/assistant messages (400).
  - agent-brains links refreshed for the `nextjs` profile.
- [x] **2026-10-07 Native Anthropic for Optimize**: `AI_OPTIMIZE_PROVIDER` resolver; 503 on misconfiguration; only complete, non-refused output is parsed. See [AI_PROVIDERS.md](../../docs/AI_PROVIDERS.md).
- [x] **2026-10-07 Optimize validation hardening**:
  - A validator failure omits the patch (`groundingStatus: failed`).
  - Every grounding flag forces diff review.
  - MIT LICENSE added.
- [x] **2026-10-07 Public copy + landing positioning**:
  - ATS presented as rule-based lint plus best-effort AI.
  - Policies corrected (local unencrypted storage; extracted text, not PDFs, sent to the provider).
- [x] **Entry TL;DR generation + layout**: dedicated rate-limited route; editable proposal reset on source change; inline action in the label row.
- [x] **CV PDF contact & link polish** (merged to `develop`): phone/timezone fields; http(s)-only links validated via `new URL`; two-row PDF header. See `.ai/features/cv-pdf-contact-polish/`.
- [x] **AI System Prompt Audit**: prompts live in contract-tested modules (`lib/ai/prompts/`); findings F-01…F-09 in `docs/AI_PROMPTS.md`. Spec: [prd-ai-prompt-audit.md](../features/ai-prompt-audit/prd-ai-prompt-audit.md).
- [x] **AI Coach project context**: projects added to the snapshot; EN+IT whole-CV routing (`lib/ai/context-selection.ts`). Spec: [prd-ai-coach-project-context.md](../features/ai-coach-project-context/prd-ai-coach-project-context.md).
- [x] **ATS pipeline hardening**: `aiUnavailable` honoured when the AI is unconfigured; the keyword score overrides the AI's; shared `lib/ats-constants.ts`.
- [x] **ATS GitHub link detection**: the PDF shows `github.com/username`; covered by `lib/ats-rules.pdf-export.test.ts`.
- [x] **SEO**:
  - `/ats-score` is a server-rendered landing page (no FAQPage schema on purpose; H1 pending keyword research).
  - Dynamic OG image and per-page social metadata.
  - The sitemap carries real per-route dates.
- [x] **Markdown for Agents**: `Accept: text/markdown` negotiation in `proxy.ts`, plus drift tests (`lib/markdown/`).
- [x] **Content Signals**: static `public/robots.txt`, because the Next robots serializer drops `Content-Signal`.
- [x] **Agent context routing, lessons gardening, career-ops assessment** ([research](../features/career-ops-research/research-career-ops.md)), **"Test Another PDF" scroll-to-top**.

## Shipped Earlier (MVP → spec backlog)
- **MVP and launch**: project setup and docs; foundation refactor; landing page; paginated live PDF preview; languages; custom section (default "Interests"); AI Optimize (chat, PII masking, `applyAiPatch`, diff modal); AI PDF import; `/dashboard` with the shared `AppHeader`; Editor Cyber Redesign (IDE-style toggle, permanent dark theme).
- **Ops and analytics**: GA4, Clarity and CookieYes via GTM; GSC, sitemap, privacy and cookie pages; anonymous stats counters on a Docker volume; production deploy (Node 22 for the DOMMatrix fix); Reddit launch posts.
- **agentkit-seo spec backlog**: P0-A ATS rules engine, P0-B JD keyword gap, P1-C Optimize grounding and P2-D structured career data are all done. Principle: determinism before AI. Cluster E (multi-platform export) is out of scope. Source: [research-agentkit-seo.md](../features/agentkit-seo-research/research-agentkit-seo.md).
