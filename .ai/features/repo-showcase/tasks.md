# Repo showcase — Tasks

Spec: [spec.md](spec.md).

## T1 — Architecture document

Status: done

- Rewrite `docs/ARCHITECTURE.md` per Behavior 4.

Verify: parse the Mermaid block; check that linked files exist. Criteria: AC2, AC3.

## T2 — README, CONTRIBUTING and CHANGELOG

Status: done
Depends on: T1 (README links to it)

- Apply Behavior 1–3, 5 and 6.

Verify: relative-link check; scripts exist in `package.json`; entries match the merged PR list. Criteria: AC1, AC4, AC5.

## T3 — Gate and plan

Status: done
Depends on: T1, T2

- Run `npm run check`.
- In the positioning plan tick only what is complete ("Why" section, `ARCHITECTURE.md`); annotate partially done items (badges and `CONTRIBUTING.md` done, issues open; changelog done, tag open; demo GIF open).

Verify: command output. Criteria: AC6.
