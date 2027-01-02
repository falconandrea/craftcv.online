# Contributing

## Setup

You need Node.js 22 and npm.

```bash
git clone https://github.com/falconandrea/craftcv.online.git
cd craftcv.online
npm ci
cp .env.example .env.local
npm run dev
```

The app runs at http://localhost:3000. The editor works without an AI key; to try the AI features, fill in the provider variables in `.env.local` (see the [README](./README.md#ai-provider-configuration)). Never commit `.env.local` or keys.

## Checks

Run this before opening a pull request:

```bash
npm run check
```

It runs the type check, ESLint with no warnings allowed and the Vitest suite, and needs no external services. While working, `npx vitest run <file>` runs a single test file. `npm run typecheck`, `npm run lint` and `npm test` run one step each (`npm run lint` alone does not fail on warnings), and `npm run build` checks the production build.

GitHub Actions runs `npm run check` on pull requests to `develop` and `main`, and again before each deploy. It does not run `npm run build` on pull requests.

## Branches and pull requests

1. Branch from `develop`, for example `feat/short-name` or `fix/short-name`.
2. Keep commits small, with [Conventional Commits](https://www.conventionalcommits.org/) messages in English.
3. Open the pull request against `develop`. Say what changes, why, what you tested and what you did not.

The maintainer releases by merging `develop` into `main`, which deploys to production.

## Rules

- [`agents.md`](./agents.md) holds the project rules, for AI agents and as a reference for everyone. Highlights: App Router only, no `useEffect` for data fetching, errors handled on every API route. `npm run check` enforces many others, and its messages say how to fix them.
- For a non-trivial feature, open an issue first. The maintainer approves a `spec.md` and `tasks.md` in `.ai/features/<slug>/` before any code. Small fixes need neither.
- Do not loosen a check (lint rules, TypeScript config, skipped tests) to make it pass.
- Code comments and documents are in English.

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for how the parts fit together.
