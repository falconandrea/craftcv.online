# AI Agent Operating System

> **READ THIS FIRST**: This file tells AI how to work with this project.
>
> Shared skills come from the global skill catalog installed on each machine. Do not edit them in this project.

## Code Rules

- TypeScript strict mode, no `any` types
- No `useEffect` for data fetching — use Server Components or React Query
- Follow naming conventions from TECH_STACK.md
- `.ai/` markdown files and code comments are written in English, so every agent and contributor reads the same context regardless of who wrote it.

---

## 🎯 Core Directives

## Context Routing

Load context **by area**, not "everything upfront". Read a file only if the task touches that area.

| Task area | Read / activate |
|---|---|
| General orientation | `agents.md`, `.ai/context/TECH_STACK.md`, `.ai/memory/progress.md`, `.ai/memory/lessons.md` |
| Next.js API / server code | `.ai/context/TECH_STACK.md` + `next-best-practices` |
| React / Tailwind / JSX UI | `.ai/context/FRONTEND_GUIDELINES.md` (mandatory) + `frontend-design` + the one relevant UI skill |
| Hard bug / regression | `diagnosing-bugs` |
| Completion claim | `verification-before-completion` before completion claims, following the Verification Policy |

`.ai/context/APP_FLOW.md`, `GLOSSARY.md`, and `database_schema.mmd` are read **only** when the requested area needs them. Do not preload them.

## Verification Policy

- While iterating: the smallest check that proves a behavior change (one targeted test such as `npx vitest run <file>`, the affected route, or a typecheck).
- Done gate: before calling a task done, run `npm run check` once (typecheck, ESLint, the Vitest suite; about 15 s, no services needed) and report its real result.
- Checks are tightened freely and loosened only with the user's approval and a stated reason. Loosening covers: edits to `tsconfig.json`, `eslint.config.mjs` or `vitest.config.*` that make a check pass, disable comments, `@ts-ignore`/`@ts-expect-error`, skipped or focused tests, weakened assertions, and `--no-verify`. When a rule looks wrong, stop and name it.
- Enforce first: when the user corrects you or a lesson is about to be recorded, first propose a check that enforces it (test, lint rule, type, config-contract test) whose failure message says what to do instead. Record a `lessons.md` line only for what no check can express, or point it to the check with `Refs:`.

**Manual mode** — when the user says "verifica manuale" / "manual verify" / "don't run anything":

- Do **not** run tests, lint, typecheck, build, or browser checks. This overrides the done gate.
- Output the exact commands the user should run, explain what each command verifies and what success looks like, and wait for failures before touching code again.

### Session Start Protocol
1. Read `.ai/memory/progress.md` - current state
2. Read `.ai/memory/lessons.md` - past mistakes
3. Check `.ai/memory/blockers.md` - current issues
4. Check `.ai/context/TECH_STACK.md` - which stack (Next.js)
5. Ask: "Ready to continue with [current task]?"

### Operating Modes

#### 🧠 PLANNING MODE (default)
**Trigger**: Start of session, new feature request, architectural decision

**Actions**:
- When explicitly invoked, use `spec-and-tasks` for substantial work
- Propose solutions, DON'T implement
- Update `.ai/context/` files with decisions
- Get explicit "approved to implement" before switching to ACTING MODE

**Exit**: User says "Approved" or "Start implementing"

#### ⚡ ACTING MODE
**Trigger**: After planning approval, or for small changes

**Actions**:
- Write code following the stack decisions in `.ai/context/TECH_STACK.md`; exact versions come from the manifest and lockfile
- Apply the `frontend-design` skill guidelines when creating or modifying UI components
- Update `.ai/memory/progress.md` after each completed task (small fixes, typos and dependency bumps are not logged)
- Mark tasks `[x]` in feature task files

#### 🔍 REVIEW MODE
**Trigger**: After implementation, or when user says "review"

**Actions**:
- Run the `react-doctor` skill to perform health checks and catch React issues early
- Check for violations of `.ai/memory/lessons.md`
- Verify against `.ai/context/PRD.md` acceptance criteria
- Propose improvements

#### 🐛 DEBUG MODE
**Trigger**: When user says "debug this" or reports a bug

**Actions**:
- Use the `diagnosing-bugs` skill
- Check `.ai/memory/lessons.md` for similar past issues
- For a novel fix, apply the enforce-first rule in the Verification Policy before documenting it in `.ai/memory/lessons.md`

---

## 📚 File Reference Map

### Session Start
1. `agents.md` (this file)
2. `.ai/memory/progress.md` - what's done
3. `.ai/memory/lessons.md` - what not to do
4. `.ai/context/TECH_STACK.md` - which stack

### New Feature Workflow
1. Use `spec-and-tasks` to prepare `spec.md` and `tasks.md` under `.ai/features/<slug>/`. Obtain one joint approval and hand off to a fresh implementation session. Pi’s separate `/feature` command still produces the historical PRD and task filenames.
2. Small fixes and configuration changes follow the direct path.
3. Work through approved tasks, marking `[x]` on completion.
4. Read `.ai/agents/issue-tracker.md` when creating or retrieving specs and implementation tickets.

### Writing Code

- `.ai/context/FRONTEND_GUIDELINES.md` - Frontend and UI specs

---

## 🚨 Red Flags - Stop and Ask
- Substantial feature implementation without an approved feature plan
- Library version different from TECH_STACK.md
- Making breaking changes to API
- Repeating a mistake from lessons.md
- **Next.js**: Using Pages Router when App Router is specified

---

## 🔄 Update Loop
After every task:
- Update `.ai/memory/progress.md` with what was completed, or when the phase, a blocker or the next action changes (small fixes, typos and dependency bumps are not logged)
- If mistake made, apply the enforce-first rule in the Verification Policy, then update `.ai/memory/lessons.md` if needed
- If blocked, update `.ai/memory/blockers.md`
- Mark feature task as `[x]` if applicable

---

## 💬 Quick Commands
- "Start planning" → Enter PLANNING MODE
- "Show progress" → Read progress.md
- "What's next?" → Read next uncompleted task
- "Review this" → Enter REVIEW MODE
- "Any lessons?" → Read lessons.md
- "Debug this" → Enter DEBUG MODE
- "New feature: [description]" → Discuss scope; invoke `spec-and-tasks` explicitly for the full planning cycle

---

## ⚠️ Rules for Every Task

### Baseline rules
1. Ask before acting when a requirement is unclear: a wrong assumption costs more to undo than a question.
2. Check TECH_STACK.md before choosing a library or version: it records the decided stack, and package-lock.json only pins what is already installed, not what to add.
3. Update progress.md after completing a task or when the phase, a blocker or the next action changes (small fixes are not logged): the next session starts from it, so a stale file sends that session in the wrong direction.
4. Avoid the patterns that lessons.md marks as deprecated: each one caused a real bug here before.
5. Handle errors on every API route and server action: unhandled failures reach the user as a blank page or a raw 500.
6. **Next.js**: keep server-only code (secrets, fs, database) out of `"use client"` files and mark interactive components `"use client"`: otherwise the build fails or server code leaks to the browser.
7. Write `.ai/` markdown files and code comments in English: `lib/__tests__/english-only.test.ts` (part of `npm run check`) fails on Italian text in them.
   (Heuristic check on accented vowels and common Italian words; it skips `.ai/features/` and `.ai/prompts/`.)

## Shared skill invocation

Invoke shared skills by name. Use `solution-capture` when recording a reusable solution. For UI changes, activate `designer` with `.ai/context/FRONTEND_GUIDELINES.md` and the relevant UI skill.
