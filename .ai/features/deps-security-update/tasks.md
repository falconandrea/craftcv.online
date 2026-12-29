# Dependency security update — Tasks

Spec: [spec.md](spec.md). All commands run in a shell-capable session on Node 22.

## T1 — Next 16.5.3

Status: done

- On `feat/deps-security-update` from the latest `develop`, record the baseline (`npm ci`, `npm audit`, `npm run check`).
- Pin `next` and `eslint-config-next` to `16.5.3` with `--save-exact --package-lock-only --ignore-scripts`. Commit.

Affected: `package.json`, `package-lock.json`.
Verify: `npm ci` with no flags, then `npm run check`. If `npm ci` fails at this intermediate step, commit T1 and T2 together and say so. Criteria: AC1.

## T2 — Clear the audit

Status: done
Depends on: T1

- Run `npm audit fix --legacy-peer-deps --package-lock-only --ignore-scripts`. Commit.
- Review the lockfile diff: production changes, majors, removed packages, `linux-arm64` binaries. Compare with the spec and report differences.

Affected: `package-lock.json`.
Verify: `npm ci` with no flags, `npm audit`, `npm audit --omit=dev`, `npm ls`; a plain `npm install --package-lock-only` leaves the lockfile unchanged; `npm ci` in a directory holding only the two package files. Criteria: AC1–AC5.

## T3 — Gate, build and PDF checks

Status: done
Depends on: T2

- Run `npm run check`, then `npm run build` with `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` pointing to a mock outside the repo.
- Import: assemble the standalone server as the Dockerfile does, point `AI_PROVIDER_BASE_URL` to a local stub (dummy credentials), post a PDF rendered by `CVDocument` and check the text the stub receives.
- Export: in `/editor` with headless Chrome (`/usr/bin/google-chrome`), download the PDF and extract its text.

Affected: none in the repository.
Verify: commands and results reported as they come out; anything that cannot run is marked not verified. Criteria: AC6–AC8.

## T4 — Progress line and draft PR

Status: in-progress
Depends on: T3

- Revise the Dependencies line in `.ai/memory/progress.md` with the real audit result.
- After the separate review and any fixes, push and open a draft PR to `develop`: changes, reason, commands run with results, what is not verified (real fonts, image build, real AI extraction, no CI on the PR), leftover findings. No merge.

Affected: `.ai/memory/progress.md`, this file (statuses).
Verify: the PR is a draft with base `develop`. Criteria: AC3, AC6–AC8.
