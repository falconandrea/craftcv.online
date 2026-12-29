# Dependency security update — Spec

> Status: approved by the user on 2026-12-29.

## Goal

The lockfile carries no known vulnerability and `next` is on its latest requested patch, with no visible change to the app. The audit of 2026-12-29 reports 13 vulnerabilities (5 moderate, 6 high, 2 critical), all in development dependencies; `npm audit --omit=dev` reports 0.

The `next` bump is also a production security update, which `npm audit` did not report: 16.5.2 fixes 8 advisories (5 high, 3 moderate) affecting 16.5.1. From the code, the only one that applies here is [GHSA-ccxq-p9j9-rxm5](https://github.com/vercel/next.js/security/advisories/GHSA-ccxq-p9j9-rxm5) (moderate): font downloads at build time through `next/font/google`, used in `app/layout.tsx`. Production stays on 16.5.1 until this is released to `main`.

## Behavior

1. `next` and `eslint-config-next` move from 16.5.1 to 16.5.3, pinned exactly. No other line of `package.json` changes.
2. `package-lock.json` is regenerated so that `npm audit` reports 0. Plain `npm audit fix` and `npm update <packages>` crash on this tree (`Cannot read properties of null (reading 'edgesOut')`), so the lockfile is generated with `npm audit fix --legacy-peer-deps --package-lock-only --ignore-scripts`.
3. The flag is used only for that generation: `npm ci` runs without flags, in CI and in the Dockerfile, and no `.npmrc` is added.
4. The app behaves as before, including PDF import and CV PDF export.

## Boundaries

Not covered: other major upgrades of direct dependencies, non-security updates chosen by hand, refactoring, graphic changes, changes to the Dockerfile or CI workflow, and the new non-blocking Vite warning about `vitest.config.ts` and the native config loader.

## Constraints

- Node 22, as in CI and the Docker image. No new dependency.
- Base and PR target: `develop`. Branch `feat/deps-security-update`, small commits, separate reviewer, draft PR, no merge. This process overrides "Do not commit or push" in `agents.md` for this branch only.
- Verification scripts, the font mock and generated files stay outside the repository.

## Measured in throwaway copies (Node 22.24.0, npm 10.9.9)

- Baseline: `npm ci` succeeds, `npm run check` passes (58 files, 941 tests).
- Candidate: `npm ci` without flags exits 0, `npm audit` reports 0, `npm ls` exits 0, a later plain `npm install --package-lock-only` changes nothing, `npm run check` passes 941 tests.
- Lockfile: 109 entries differ (68 version changes, 10 added, 31 removed). In production only `next`, `@next/env` and `@next/swc-*`. In development, among others: `vite` 8.1.4→8.4.6, `rolldown` 1.1.5→1.6.0, `vitest` 4.1.10→4.1.12, `undici` 7.30.0→7.30.5, `cross-spawn` 7.0.6→7.1.2, `parse5` 8.0.1→8.1.1. npm 11 without the legacy flag gives a diff of the same size.

These are planning measurements: the implementation repeats them on the branch, and resolved versions may differ if the registry has moved.

## Edge cases

- `npm run build` already fails on the baseline in this workspace because `fonts.googleapis.com` is blocked. It is run with Next's `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` pointing to a mock file, and the build with real fonts is reported as not verified.
- The Docker daemon is not available: only the `npm ci` step of the image can be reproduced; the image build is reported as not verified.
- CI runs only on push to `main` or manual dispatch, so the PR to `develop` has no automatic check.
- No AI provider key: PDF import is checked against a local stub model; real AI extraction is reported as not verified.
- A PDF check that cannot run is reported as not verified, never as passed.
- A new advisory published before implementation is fixed if it needs no direct major upgrade; otherwise it is listed with its reason.

## Decisions

- **`entities` 8.1.0→9.0.0 (transitive, development only, via `jsdom` → `parse5`) is accepted.** `parse5` up to 8.1.0 has a high advisory and 8.1.1 requires `entities` 9. The alternative leaves that advisory open.
- **Removal of `canvas` 3.2.1 and its `prebuild-install` subtree from the lockfile is accepted.** It is an optional peer of `jsdom`, development only. PDF import uses `@napi-rs/canvas`, which stays.
- **Lockfile generation over `overrides` or `.npmrc`**: it keeps `package.json` to two version changes and leaves installs unchanged.

## Observable acceptance criteria

- AC1: the `package.json` diff against `develop` is exactly the `next` and `eslint-config-next` versions, both `16.5.3`.
- AC2: on a clean checkout, `npm ci` with no flags exits 0 and leaves the lockfile unchanged; the same holds with only `package.json` and `package-lock.json` present, as in the Dockerfile `deps` stage.
- AC3: `npm audit` reports 0, or each leftover is listed with its reason; `npm audit --omit=dev` reports 0; `npm ls` exits 0.
- AC4: no direct dependency changes major; the only transitive major is `entities` 9. Any other one is reported before the PR.
- AC5: the lockfile still lists the `linux-arm64` binaries of `@next/swc` and `@napi-rs/canvas` (the deploy platform).
- AC6: `npm run check` passes (typecheck, ESLint, tests) and `npm run build` succeeds, with the font mock declared.
- AC7: on the built standalone server, assembled with the packages the Dockerfile copies, posting a CV PDF rendered by `CVDocument` to `/api/ai/import-pdf` delivers the CV text to the stub model; or declared not verified.
- AC8: exporting from the editor in headless Chrome downloads a PDF whose extracted text contains the CV content; or declared not verified.

## Residual assumptions

- `entities` 9 is accepted rather than leaving the `parse5` high advisory open (recommended).
- The optional `canvas` removal is accepted (recommended).
- Other transitive updates produced by the audit fix are accepted as they resolve.
- `.ai/memory/progress.md`: no log entry for the bump, per `agents.md`; only the Dependencies line under Known Limits, which says advisories remain in dev, is revised in place. Veto if you want the file untouched.
- A single `tasks.md`, as in the recent features, instead of the per-ticket files described in `.ai/agents/issue-tracker.md`.
- The planning documents are committed on the feature branch.
