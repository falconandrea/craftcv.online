# Repo showcase — Spec

> Status: approved to proceed by the user on 2026-12-25 without prior reading of the spec; assumptions to confirm at PR review.

In-repo documentation items of Phase 1 of the [online positioning plan](../online-positioning/plan.md).

## Goal

A developer or recruiter opening the repository understands in about 30 seconds what CraftCV does, why its AI is constrained, how it is built and how to contribute.

## Behavior

1. **README badges** — license, and the existing GitHub Actions workflow (`deploy.yml`, branch `main`), which runs the checks and then deploys. One workflow, so one badge.
2. **README "Why"** — a short section before Features: language models tend to add metrics and skills a CV never had; what the code does about it in AI Optimize; what it does not guarantee. Links to the grounding code and to `docs/ARCHITECTURE.md`.
3. **README contributing** — one line linking `CONTRIBUTING.md` and `CHANGELOG.md`; the Node.js prerequisite matches what the project runs on.
4. **`docs/ARCHITECTURE.md`** — a Mermaid diagram of the current data flow (browser editor and storage, server routes, optional AI provider, grounding checks, deterministic ATS rules), short notes on each part, and the spec-driven, AI-assisted workflow with one real spec → implementation → test example. The obsolete historical sketch is removed (Git keeps it).
5. **`CONTRIBUTING.md`** — setup, checks, branch and PR flow, where the rules live. One page at most.
6. **`CHANGELOG.md`** — releases by date, from merged PRs into `main`. No version numbers.

## Boundaries

Not covered: demo GIF, Git tag or GitHub release, social preview image, GitHub issues, other README sections, application code. README lines about ATS privacy and processing stay untouched: another branch (`feat/ats-check-without-ai`) edits them.

## Constraints

- Every technical claim is checked against the code, not copied from older docs. Grounding claims keep the limits already documented (heuristic; does not verify career history).
- No invented numbers, users or results.
- English, plain wording, links relative and working.

## Observable acceptance criteria

- AC1: README has the two badges, the "Why" section and the links; both badge targets match the repository and an existing workflow file.
- AC2: the Mermaid block parses, and each node corresponds to code that exists.
- AC3: the workflow example links to existing spec, code and test files.
- AC4: commands in `CONTRIBUTING.md` exist in `package.json`; it does not contradict `agents.md`.
- AC5: each changelog entry maps to a merged PR; dates are merge dates into `main`.
- AC6: no broken relative link in the changed files; `npm run check` passes.

## Residual assumptions

- Contributions target `develop`; `main` is the release branch that deploys (matches the merged PR history).
- Changelog groups by release date until the user picks a version for the first tag.
