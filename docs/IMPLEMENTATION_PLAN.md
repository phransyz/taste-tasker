# IMPLEMENTATION_PLAN — Feast Planner

## Delivery strategy

Build the full product in phased, usable increments. Establish shared domain foundations early, but do not implement every future module before it is needed. Each phase includes migrations, tests, documentation updates, and a usable UI slice.

## Phase 0 — Project bootstrap and technical validation

**Deliverables**
- PNPM workspace and Next.js App Router application.
- Strict TypeScript, Tailwind, shadcn/ui baseline.
- Drizzle schema/migration setup.
- PGlite local/test adapter and PostgreSQL production adapter.
- CI checks: format, lint, typecheck, tests, build.
- Secure single-user local authentication design and first implementation.
- Vercel deployment skeleton and environment validation.
- Validate PGlite/PostgreSQL migration and query compatibility.

**Exit criteria**
- Fresh clone can install, run locally, migrate, test, and build.
- Protected route and session behavior tested.
- Production database connectivity works in a deployment preview.

## Phase 1 — Meal and recipe foundation

**Deliverables**
- Create/edit/archive meal; date, serving time, guest count, timezone, equipment, restrictions, availability, dessert preference.
- Recipe library with manual recipe entry and structured recipe versions.
- Recipe intake inbox foundation for social-media URLs, pasted text, uploaded assets, and validated bulk seed imports; extraction can be phased behind manual correction.
- Source/provenance model including platform/creator attribution and original/adapted separation.
- Meal workspace and dashboard.
- Duplicate meal foundation with reset execution state.

**Exit criteria**
- Chef can create a meal and manually add structured recipes.
- Original and adapted versions remain distinct.
- Meal duplication creates an independent meal.

## Phase 2 — Recipe research and menu intelligence

**Deliverables**
- Web-search provider abstraction and recipe extraction pipeline.
- Personal recipe-library search integrated with public web discovery.
- Social-media recipe extraction adapters where access and terms permit; review queue, duplicate detection, and field-level provenance.
- Recipe Researcher and Adaptation agent.
- Restriction model and restriction-change invalidation/research flow.
- Menu category coverage and Menu Critic.
- Chef approval workflow and agent activity view.
- AI-created recipe labeling.

**Exit criteria**
- Chef can research, compare, adapt, and approve recipes.
- New restrictions cause affected recipes to be re-evaluated and alternatives researched.
- Menu cannot be approved without protein, starch, and vegetable coverage.
- Dessert preference is explicitly resolved.

## Phase 3 — Ingredient normalization and grocery management

**Deliverables**
- Canonical ingredient catalog, aliases, units, safe conversions, and ingredient-specific estimated conversions.
- Preferred purchase units, package rounding, and transparent surplus estimates (for example, garlic bulbs versus cloves).
- Grocery Coordinator and deterministic aggregation service.
- Owned inventory, meal-owned quantities, purchase entries.
- Consolidated/category/store grocery views.
- Recalculation on recipe/guest-count changes.

**Exit criteria**
- Consolidated quantities are traceable to recipes.
- Partial ownership and purchases calculate remaining quantities correctly.
- Ambiguous unit conversions are flagged rather than guessed.

## Phase 4 — Prep planning and food safety

**Deliverables**
- Prep Coordinator and ingredient-level task generation.
- Compatible prep consolidation across recipes.
- Safety source registry and review records.
- Food Safety Agent with approved/conditional/rejected/needs-review outcomes.
- Advance-preparation storage/cooling/reheating task modeling.
- Prep Timeline UI and execution tracking.

**Exit criteria**
- Every advance-preparation task has a current safety review.
- Unknown or rejected tasks cannot be shown as approved.
- Prep task quantities and recipe references are traceable.

## Phase 5 — Cooking schedule and execution

**Deliverables**
- Deterministic dependency/resource scheduling engine.
- Gantt view and accessible list alternative.
- Chef availability and equipment constraints.
- Planned/actual task tracking.
- Delay reporting and proposed schedule revision workflow.
- Kitchen tools from `docs/features/`: Cook Mode, Scaler, Converter, Use It Up, Cook Together (suggested order in `docs/features/README.md`).
- Safety re-review on affected timing changes.

**Exit criteria**
- Schedule respects dependencies, equipment, availability, and safety constraints.
- Late-running scenario produces a safe proposal or clearly reports infeasibility.
- Chef approval required before committing revisions.

## Phase 6 — Calendar and product hardening

**Deliverables**
- Optional read-only calendar connection and busy-time import.
- Privacy-minimized calendar storage and disconnect handling.
- Historical meal search, duplication/reuse, export.
- End-to-end meal lifecycle tests.
- Operational monitoring, backups, error recovery, accessibility and security review.

**Exit criteria**
- Calendar is read-only at both API and permission levels.
- Completed meals can be duplicated without modifying history.
- Full meal lifecycle passes E2E tests in production-like environment.

## Cross-phase work

- Maintain data versioning and stale-artifact invalidation.
- Persist agent runs and proposals; validate Vercel-compatible durable execution before long-running research is introduced.
- Keep provider adapters replaceable.
- Add migration compatibility tests for PGlite and PostgreSQL.
- Update `AGENTS.md` and domain docs when implementation decisions change.

## Priority order

P0: correctness, safety, provenance, chef approval, data integrity.
P1: workflow usability, grocery consolidation, prep and schedule clarity.
P2: calendar, exports, historical insights, visual polish.

## Risks and decision gates

1. **Vercel long-running agent work:** choose and test a durable job mechanism before complex multi-step agents.
2. **PGlite/PostgreSQL parity:** test real migrations and queries early; isolate unsupported features.
3. **Recipe site extraction:** support manual correction and avoid assuming universal site compatibility or content rights.
4. **Food-safety scope:** maintain authoritative, current sources; never treat LLM output alone as approval.
5. **Unit normalization:** only combine when dimensions and ingredient-specific conversions are sound.
6. **Gantt library:** validate licensing, accessibility, timezone behavior, and interaction model before committing.

## Additional acceptance gates for recipe backlog and purchasing

### Recipe backlog

- Seed recipes through manual entry and documented bulk import.
- Submit social-media links and supported user-provided media/text into a reviewable inbox.
- Search approved personal-library recipes alongside public web results.
- Preserve platform/creator/source attribution and field-level uncertainty.
- Verify duplicate detection and that import never silently overwrites an existing recipe.
- Confirm unsupported/inaccessible social posts have a usable manual fallback.

### Purchase-unit recommendations

- Aggregate compatible recipe requirements before converting to purchase units.
- Verify exact conversions and estimated ingredient-specific conversions are displayed differently.
- Example fixture: `1 bulb + 2 cloves` with an illustrative `10 cloves/bulb` factor yields approximately `12 cloves`, recommends `2 bulbs`, and shows approximately `8 cloves` surplus.
- Verify chef overrides, preferred purchase units, owned/purchased quantities, and conversion snapshots persist across recalculation.
- Verify uncertain conversions remain unresolved rather than being silently guessed.
