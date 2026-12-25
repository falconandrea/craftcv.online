# Grounding entry matching — Spec

> Status: approved by the user on 2026-12-25 with D1 (a), D2 (a), D3 (a). The presentation of removed entries (Behavior 9) was proposed with a mockup in the same exchange; confirm at PR review.

Follow-up to [ai-grounding](../ai-grounding/prd-ai-grounding.md). Scope: `validatePatch` (AI Optimize).

## Goal

A protected value is never moved onto another entry, and a change the validator cannot vouch for is flagged, so quick APPLY goes through the diff review.

## Observed today (throwaway probe, 2026-12-25)

- P0 (new): a new "Lead" role prepended at the same company **takes the old entry's dates and location** (`2022-01→null` becomes `2020-01→2021-12`, Roma). Appended instead, it passes unchecked.
- P1: reordered certifications swap years (AWS 2020 / CKA 2023 → CKA 2020 / AWS 2023), shown as PROTECTED. Removing the first, or adding one first, also overwrites years, the new certification's included.
- P2: renamed company with `2018-01→2022-12`, or institution with year 2018: no date/year flag (the institution gets no flag at all); a blanked location stays blank.
- P3: `endDate: null → "2025-01"` passes with no flag; so does a year added to a certification that had none.
- P4: an appended experience (new company, CTO, "40%", Kubernetes) and an added project produce no flag. A reordered, unchanged list reports a false "30%" metric and passive opener.
- Entry removed by the model: no flag (APPLY deletes it).
- Already correct: year blanked/omitted and title renamed in place are restored; a reopened ended job is restored.

## Behavior

1. **One association per section** (experience, education, certifications, projects), shared by location restore, date/year protection, text, metric and style checks. No check pairs entries by array position.
2. **Identity:** experience and education as today; certifications title+issuer, then title; projects name+role, then name.
3. **Claims:** a full-identity match always beats a fallback match (company, institution, title or name only). Two fallback claims on one CV entry that protected values cannot separate: neither is associated. A fallback match is not claimed when every candidate differs from it, that is when both sides state dates/year and every such pair differs: that is a replacement (D2), so the proposed values are kept and both "removed" and "new" lines appear.
4. **Matched entry:** existing values are restored as today.
5. **Unmatched patch entry** (new or renamed): kept as proposed and flagged. Its text is scanned; its metrics are compared with all metrics in the CV. Existing company/role flags stay.
6. **Unmatched CV entry** in a returned section: flagged as removed, not put back.
7. **Value added where the CV had none** (end date, start date, year) on a matched entry: kept and flagged. An end date counts only if it contains a digit ("Present" is ignored).
8. **Renamed entry, location:** restored only when exactly one patch and one CV entry are left in the section and their dates/year are identical. Dates are never restored across a rename.

9. **Showing a removed entry:** its CHECK line comes first among the CHECK lines and says that applying removes it from the CV. In the diff modal the entry carries a "REMOVED" tag in the CURRENT column, where every entry is struck through today and a removed one looks like any other. The tag must never land on another entry if the CV changed after the proposal. No extra confirmation checkbox.

Flags of 5–7 are entries in `flaggedInventions` with their own category, so routing to the diff review needs no change.

## Boundaries (out of scope)

- Scanning project names and roles for invented terms.
- Metric units the pattern does not know ("12 people", "500 customers").
- Semantic checks (whether a claim is true or plausible).
- Positional comparison in `summarize-changes.ts`, the diff layout, and between bullets inside one entry.
- Languages and custom section; engine rewrite; new dependencies.

## Constraints

- TypeScript strict, no `any`; existing tests stay unmodified.
- No new false positives on the Italian and false-positive regressions; an unchanged, reordered CV produces no flags.
- Ambiguity that could corrupt values still discards the section, as today.

## Decisions (user, 2026-12-25)

- **D1 — New flags use a neutral "CHECK" badge** in the report and diff modal, not counted in the unsupported-additions telemetry: a job the user asked to end must not read as invented.
- **D2 — A rename with changed dates is flagged, not restored:** it cannot be told apart from a replacement. This includes a renamed certification, whose year is restored by position today. It applies to every section, fallback matches included: the cost is that a reworded role with reformatted dates shows as removed + new, while blanked dates, or only one of start/end changed, are still restored.
- **D3 — Removed entries are flagged.** They are silent today.

## Acceptance criteria

- AC1: any reorder, insertion or removal of certifications leaves each matched certification with its own year and adds no PROTECTED flag.
- AC2: a new role at the same company, prepended or appended, keeps its own dates and location and is flagged; the old entry is unchanged.
- AC3: a renamed company or institution with changed dates/year is flagged; with unchanged ones and a blank location, the single leftover gets its location back.
- AC4: ending a current job, or adding a missing year, keeps the value and flags it.
- AC5: added experience, education, certification and project entries are flagged; new metrics and terms in added experience/projects are reported.
- AC6: a reordered, unchanged experience or project list yields an empty report.
- AC7: each flag above makes quick APPLY open the diff; nothing the user may have asked for is dropped.
- AC8: a removed entry has a CHECK line that names it and the consequence, and a visible REMOVED tag on that entry only; with a CV edited since the proposal, no tag appears on a different entry.
- AC9: `npm run check` passes with existing tests unmodified.

## Docs alignment with PR #31

`docs/ARCHITECTURE.md` (grounding table and known gaps) is changing on `docs/repo-showcase`.
- PR #31 merged first: merge `develop` here and update that section in this PR.
- This PR merged first: PR #31 must merge `develop` and update the section before it merges; say so in this PR's description.

In both cases this PR updates `docs/AI_PROMPTS.md` (the "Date/year comparisons still use array position" sentence and the contract-map row) and the grounding line in `.ai/memory/progress.md`.

## Residual assumptions

- Added values are flagged, not blocked: the user may have asked for them.
- Additions are flagged in all four sections, not only experience and projects.
- A translated CV whose institutions or companies change name will show extra CHECK flags.
- Known limit: an entry with a blank company, institution, title or name has no identity to match on; reworded, it shows as removed + new.
- Known limit: merged roles (Developer 2015–2017 and Senior 2018–2020 proposed as one Lead 2015–2020) are cut back to 2015–2017; the blocked date and the removed role are reported.
- Known limit: a new entry can inherit a removed entry's location when their dates/year are identical and its own location is blank.
- Known limit: a numeric year already stored in the CV (2015 against "2015") shows a harmless PROTECTED line.
