# AGENTS.md — Project Directives

> Stable agent policy for this project. Volatile status lives in `.ai/memory/progress.md`, never here.
>
> Shared skills come from the global skill catalog installed on each machine. Do not edit them in this project.

## Ownership and precedence

One fact type, one owner:

| Fact | Owner |
|---|---|
| Instructions and stable agent policy | `agents.md` (this file) |
| Product, architecture, domain, stack, design system, ADRs | `.ai/context/` |
| Approved feature requirements and ordered tasks | `.ai/features/<feature>/` |
| Non-obvious, project-specific, reusable lessons | `.ai/memory/lessons.md` |
| Current phase, active task, blockers, next actions | `.ai/memory/progress.md` |
| Conversation/session narrative | Session transcript or the active session, never project docs |
| Implementation facts | Code, tests, config, migrations, database schema |

When sources conflict, resolve in this order:

current user request and approved feature spec
→ project `agents.md`
→ scoped context/ADRs
→ curated lessons
→ session history

Code and database artifacts remain authoritative for implementation facts. Do not duplicate them into docs, and do not create a second source of truth.

## Context routing

Load context by task, never the whole `.ai/` tree. Read a file only when the task touches its area.

| Task area | Read |
|---|---|
| General orientation | `agents.md`, `.ai/context/TECH_STACK.md`, `.ai/memory/progress.md`, `.ai/memory/lessons.md` |
| Next.js API / server code | `.ai/context/TECH_STACK.md` |
| React / Tailwind / JSX UI | `.ai/context/FRONTEND_GUIDELINES.md` + the `designer` skill and the one relevant UI skill (`frontend-design`) |
| Hard bug / regression | `diagnosing-bugs` |
| Anything else | The skill or `.ai/context/` file matching the area: `APP_FLOW.md`, `API_CONTRACTS.md`, `BACKEND_STRUCTURE.md`, `PRD.md` only when needed |

`GLOSSARY.md` and `database_schema.mmd` do not exist in this project.

Skill details live in the skills themselves; do not preload or copy them here.

## Stable directives

- For non-trivial feature work, follow the `spec-and-tasks` skill: no code before the approved `spec.md` + `tasks.md` under `.ai/features/<slug>/`. Small fixes and configuration changes need no spec. Read `.ai/agents/issue-tracker.md` when creating or retrieving specs and implementation tickets.
- Read `.ai/context/TECH_STACK.md` before technical decisions (it records the decided stack; `package-lock.json` only pins what is installed) and `.ai/memory/lessons.md` before starting work.
- Update `.ai/memory/progress.md` when completing a task from the task list or when the phase, a blocker or the next action changes; small fixes, typos and dependency bumps are not logged (Git history records them). Revise current state, blockers and open next actions in place, keeping evidence links and limits. Mark completed tasks `[x]` in the feature task files. Use `progress-gardener` for accumulated-history cleanup with proposal approval.
- Enforce first: when the user corrects you or a lesson is about to be recorded, first propose a check that enforces it (test, lint rule, type, config-contract test) whose failure message says what to do instead. Record a `lessons.md` line only for what no check can express, or point the line to the check with `Refs:`.
- Never install a dependency without checking it is not already present, and keep to the stack decisions in `TECH_STACK.md`.
- Never store credentials, temporary URLs, or personal data in auto-loaded files.
- UI decisions defer to `.ai/context/FRONTEND_GUIDELINES.md`; deviations need explicit user approval.
- Stop and ask before: implementing a substantial feature without an approved plan, making breaking changes to an API, or repeating a mistake recorded in `lessons.md`.
- Ask before acting when a requirement is unclear: a wrong assumption costs more to undo than a question.
- After UI work, run the `react-doctor` skill to catch React issues early.

## Project rules

- TypeScript strict mode, no `any` types.
- No `useEffect` for data fetching; use Server Components or React Query.
- Handle errors on every API route and server action: unhandled failures reach the user as a blank page or a raw 500.
- Next.js: use the App Router, never the Pages Router.
- Next.js: keep server-only code (secrets, fs, database) out of `"use client"` files and mark interactive components `"use client"`; otherwise the build fails or server code leaks to the browser.

## Verification

- While iterating: the smallest check that proves a behavior change (one targeted test such as `npx vitest run <file>`, the affected route, or a typecheck).
- Done gate: before calling a task done, run `npm run check` once (typecheck, ESLint, the Vitest suite; about 15 s, no services needed) and report its real result.
- A check that needs an unavailable service is reported as not run, never as passed.
- Manual mode ("verifica manuale" / "manual verify" / "don't run anything"): run nothing; output the exact commands for the user, explain what each verifies and what success looks like, and wait. It overrides the done gate.
- Checks are tightened freely and loosened only with the user's approval and a stated reason. Loosening covers: edits to `tsconfig.json`, `eslint.config.mjs` or `vitest.config.*` that make a check pass, disable comments, `@ts-ignore`/`@ts-expect-error`, skipped or focused tests, weakened assertions, and `--no-verify`. Show the diff and the reason before updating snapshots. When a rule looks wrong, stop and name it.

## Conventions

- Follow existing code style and naming; `.ai/` markdown files and code comments are in English.
- Comments explain why: a non-obvious choice, workaround, external constraint or rejected alternative. If a line needs a what comment, rename or extract instead.
- A comment describes the code as it is now. Change history belongs in the commit or PR, and removed code in Git.
- A TODO/FIXME carries a concrete reason, and exists only when asked or truly needed.
- Do not commit or push; the user reviews before committing.
- Respond in Italian unless the context requires English. Be concise; ask when in doubt.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
