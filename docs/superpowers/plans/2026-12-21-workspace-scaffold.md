# Workspace scaffold (issue #2): implementation plan

**Goal:** a fresh clone installs, checks, tests and builds. Spec: `docs/superpowers/specs/2026-12-21-phase-0-bootstrap-design.md`.
**Branch:** `chore/scaffold` off `origin/main`, merged by PR with `Closes #2`. Never push to `main`. I ask before each commit.
**Fixed:** Node 24, pnpm 11.1.2, latest stable Next.js, strict TypeScript, no `any`, oxlint, oxfmt, Vitest, Zod.
**Not here:** database code (#3), auth rules (#4), Tailwind and shadcn/ui (#5), CI (#6).

## Task 1: workspace and tooling
- Create root `package.json` (`packageManager`, `engines`), `pnpm-workspace.yaml`, `tsconfig.base.json`, `.nvmrc`, `vitest.config.ts`, `.oxlintrc.json`.
- Create `packages/domain` (`@feast/domain`) and `packages/database` (`@feast/database`), source-only, each exporting nothing yet.
- `domain` depends on neither `database` nor Next.js.
- Root scripts: `dev`, `build`, `format`, `format:check`, `lint`, `typecheck`, `test`.
- Add `node_modules`, `.next`, `*.tsbuildinfo`, `.pglite` to `.gitignore`.
- Check: install, `format:check`, `lint`, `typecheck` and `test` all exit 0.

## Task 2: Next.js app
- Create `apps/web` with App Router: root layout (`lang="en"`, title "Feast Planner") and a placeholder home page.
- List both packages in `transpilePackages`.
- Check: `pnpm build` passes and `pnpm dev` serves the page. Screenshot it.

## Task 3: environment validation, test first
- Create `apps/web/lib/env.ts`: `parseEnv(source: Record<string, string | undefined>): Env`, where `Env` is `{ NODE_ENV: 'development' | 'test' | 'production'; DATABASE_URL?: string }`.
- Call it from `apps/web/instrumentation.ts`, so it runs at server start and not during `next build`.
- Tests: development without a URL passes; production without one throws and names `DATABASE_URL`.
- Tests: an empty string counts as unset; a non-`postgres://` or `postgresql://` URL throws; errors never echo the value.
- Create `.env.example` with a placeholder only.
- Check: tests fail before the code and pass after; a production start without the URL fails.

## Task 4: fresh-clone proof
- Add setup commands to `README.md`.
- Clone into a scratch folder; run install, checks, tests and build with no `.env.local`.

## Review focus
- Build must not need production secrets.
- pnpm 11 blocks dependency build scripts; allow only the ones needed, by name.
- Wrong Node version should give a clear message (`engines`).
- Scripts must work from a clean clone, not just this machine.
- A database password must never appear in an error or log.

## How to run it
I recommend I do it myself in this session, with one review at the end: the tasks are small and depend on each other.
