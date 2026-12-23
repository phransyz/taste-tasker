# MEMORY — Long-standing decisions

Read this before planning or building. It indexes decisions; the linked docs hold the detail.
Add an entry when the chef settles something. To reverse one, replace it and note the date. Do not record open proposals as decisions.

## Product

- Personal, single-chef app. No roles, sharing, or public sign-up. (PRD §3, §4)
- The chef decides. Agents research and propose only. (AGENTS.md)
- Every menu covers protein, starch, and vegetable. Dessert is optional and always asked. (PRD §6)
- Safety constraints are hard. Unknown is not approved. No one overrides a food-handling review. (FOOD_SAFETY §9)
- The chef alone may let one dish break a dietary restriction, e.g. dairy in a dairy-free meal. (FOOD_SAFETY §8.1, 2026-12-21)
- Cook Mode, Scaler, Converter, Use It Up, and Cook Together are in scope, inside the cooking feature. (PRD §9, 2026-12-21)
- Calendar is optional and read-only. (PRD §12)
- No automatic ordering, payment, or delivery. (PRD §3)
- Historical meals are preserved; duplicating creates a new meal. (PRD §13)

## Recipes and grocery

- Original source, adaptations, and AI-created recipes stay distinct and labelled. (PRD §6)
- Every import waits in a review inbox; nothing enters or changes the library without chef approval. (PRD §6)
- Imports are approved in batches: default 10, adjustable up to 50. (PRD §6, 2026-12-21)
- Muse catalog: public repo `phransyz/recipe-book-export`, `main` only, matched on `id`, updated weekly. (docs/integrations/MUSE-EXPORT-SCHEMA.md)
- Recipe quantities and purchase quantities are separate. Estimated conversions are labelled; unknown ones are never guessed. (PRD §7)

## Technical

- Next.js App Router, TypeScript strict, PNPM, Tailwind, shadcn/ui. (TECH_STACK)
- Drizzle; PGlite locally and in tests, PostgreSQL in production. (TECH_STACK)
- Vercel. No in-process durable state; pick a job mechanism before Phase 2. (ARCHITECTURE §5)
- Local single-user auth: hashed password, hashed opaque session tokens, secure cookies. (TECH_STACK)
- Zod at every boundary; deterministic logic in tested TypeScript, not prompts. (AGENTS.md)
- Vitest and Playwright; GitHub Actions. (TECH_STACK)
- Dev URLs via portless: `feast-planner.dev`, and `<folder>.feast-planner.dev` for every worktree, enforced by `scripts/dev.mjs`. (AGENTS.md, 2026-12-22)
- All worktrees live in `.worktree/` at the repo root, untracked. (AGENTS.md, 2026-12-22)
- One function per file; types in `.types.ts` files beside their owner, shared ones in `packages/domain/types/`. Only Next.js route exports are exempt. (AGENTS.md, 2026-12-22)
- Modular monolith; fewer packages is fine if the logical boundaries hold. (ARCHITECTURE §1, §3)

## Process

- Build in phases per IMPLEMENTATION_PLAN, smallest coherent slice first. (README)
- Manage work with GitHub Issues and a GitHub Project; `TODO.md` holds the outline and order, not status. (2026-12-21)
- Prefer parallel work wherever dependencies allow. (2026-12-21)
- When showing issues, give each worktree link and, where possible, start it and give its portless URL. (2026-12-22)
- Never commit secrets; `gitleaks` scans before every commit and push and in CI. (AGENTS.md, 2026-12-22)
- Never push to `main`. Work on a feature branch and merge through a pull request. (2026-12-21)
- Precedence: chef's explicit decisions, PRD, domain docs, architecture/stack, plan. DATA_MODEL rules data structures; Muse docs rule only Muse data. (README)
- Report doc conflicts; do not silently pick. (README)
