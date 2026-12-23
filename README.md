# Feast Planner — Project Documentation

This repository holds the Feast Planner application and its product and engineering specification.

## Setup

Requires Node 24 (`.nvmrc`), pnpm 11, and [portless](https://portless.sh) (`npm install -g portless`). Committing also needs [gitleaks](https://github.com/gitleaks/gitleaks) (`brew install gitleaks`). Local development needs no environment variables.

The dev server is served at `https://feast-planner.dev`; a git worktree is served at `https://<folder-name>.feast-planner.dev`. The `.dev` ending comes from the portless proxy, so start it once with `portless proxy start --tld dev` if it is not already running that way.

```sh
pnpm install --frozen-lockfile
pnpm dev            # https://feast-planner.dev

pnpm format:check   # `pnpm format` to fix
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Without `DATABASE_URL`, development uses PGlite in `.pglite/` at the repo root. Apply migrations with `pnpm db:migrate` (it also reads `apps/web/.env.local`); stop `pnpm dev` first when using PGlite, which allows one process at a time. After changing `packages/database/schema.ts`, run `pnpm --filter @feast/database db:generate` and commit the result. Set `TEST_DATABASE_URL` (a role allowed to create databases) to run the database tests on PostgreSQL too. On Vercel with Neon, set `DATABASE_URL` to Neon's pooled connection string.

To set variables, copy `apps/web/.env.example` to `apps/web/.env.local`. The production server (`pnpm --filter ./apps/web start`, after `pnpm build`) requires `DATABASE_URL`; the build does not.

## Confirmed decisions

- Personal, single-chef application.
- Next.js App Router, React, TypeScript, PNPM.
- PGlite for local development and tests; PostgreSQL for production.
- Drizzle ORM and shared migrations.
- Local single-user authentication with secure sessions.
- Vercel deployment with managed PostgreSQL.
- Optional, read-only calendar integration.
- Store structured recipe content, original source references, and separately versioned adaptations.
- Completed meals can be duplicated and reused.
- Published recipes are preferred; AI-created recipes are allowed when clearly identified and validated.
- Chef approval is required for menu decisions, adaptations, and schedule revisions. Only the chef can grant a per-dish dietary restriction exception. No one can override a food-handling safety review, and no agent can approve any exception.

## Document map

| Document | Authority |
|---|---|
| `AGENTS.md` | Instructions for AI coding agents and contributors |
| `MEMORY.md` | Index of long-standing decisions |
| `TODO.md` | Order of work, linked to GitHub issues |
| `apps/` | Applications (`apps/web`: the Next.js app) |
| `packages/` | Shared workspace packages (`domain`, `database`) |
| `docs/PRD.md` | Product scope, workflows, requirements, acceptance criteria |
| `docs/ARCHITECTURE.md` | System boundaries, runtime architecture, data flow |
| `docs/TECH_STACK.md` | Technology choices and implementation conventions |
| `docs/DATA_MODEL.md` | Domain entities, relationships, invariants |
| `docs/AGENT_DESIGN.md` | Agent responsibilities, tools, approvals, execution model |
| `docs/FOOD_SAFETY.md` | Safety policy, review lifecycle, authoritative sources |
| `docs/SCHEDULING.md` | Task model, dependency graph, Gantt behavior, replanning |
| `docs/DESIGN.md` | UX principles, navigation, responsive behavior |
| `docs/IMPLEMENTATION_PLAN.md` | Phases, milestones, dependencies, deliverables |
| `docs/TESTING.md` | Test strategy, fixtures, acceptance scenarios |
| `docs/features/` | Muse feature specs; authoritative only for Muse data |
| `docs/integrations/MUSE-EXPORT-SCHEMA.md` | Format and sync contract of the Muse recipe export |

## Recipe catalog

Instagram recipe catalog, exported weekly by Muse: <https://github.com/phransyz/recipe-book-export>. Ingestion contract: [`docs/integrations/MUSE-EXPORT-SCHEMA.md`](docs/integrations/MUSE-EXPORT-SCHEMA.md).

## Source of truth and precedence

1. Explicit user decisions in the current project conversation.
2. `docs/PRD.md` for product behavior.
3. Domain-specific documents for their respective areas.
4. `docs/ARCHITECTURE.md` and `docs/TECH_STACK.md` for implementation structure and tools.
5. `docs/IMPLEMENTATION_PLAN.md` for sequencing.

`docs/DATA_MODEL.md` is the source of truth for data structures. The Muse documents (`docs/features/`, `docs/integrations/MUSE-EXPORT-SCHEMA.md`) are authoritative only about Muse data; map that data into the data model, never the reverse.

If documents conflict, do not silently choose. Report the conflict and propose a minimal resolution. Update all affected documents after a decision.

## Recommended reading order for implementation agents

1. `AGENTS.md`
2. `docs/PRD.md`
3. `docs/ARCHITECTURE.md`
4. `docs/TECH_STACK.md`
5. `docs/DATA_MODEL.md`
6. `docs/AGENT_DESIGN.md`, `docs/FOOD_SAFETY.md`, and `docs/SCHEDULING.md`
7. `docs/DESIGN.md`
8. `docs/IMPLEMENTATION_PLAN.md`
9. `docs/TESTING.md`

## Initial implementation rule

Do not scaffold every planned feature at once. Implement the smallest coherent vertical slice for each phase, with migrations, tests, and usable UI. Keep interfaces extensible, but avoid speculative abstractions without a concrete use case.

## Additional product requirements captured

- Personal recipe backlog, including social-media sources, is a first-class discovery source alongside public web research. Imports use a review inbox, preserve creator/platform attribution, expose extraction uncertainty, and support manual correction and validated bulk seeding.
- Grocery consolidation distinguishes recipe quantities from practical purchase units. Ingredient-specific estimated conversions (for example, garlic bulbs to cloves) are transparent, configurable, and separate from exact unit conversions. Purchase recommendations round appropriately and display estimated surplus.

See `docs/PRD.md`, `docs/DATA_MODEL.md`, `docs/AGENT_DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`, and `docs/TESTING.md` for the corresponding requirements.
