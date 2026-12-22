# ARCHITECTURE — Feast Planner

## 1. Architectural style

A modular monolith built with Next.js App Router and TypeScript. Domain logic is organized into explicit modules/packages, not scattered across pages or server actions. This keeps initial deployment simple while allowing future extraction of long-running workers or integrations if justified.

## 2. Runtime layers

1. **Presentation:** Next.js pages, layouts, client components, accessible forms, Gantt and checklist views.
2. **Application:** use cases, authorization, orchestration, transactions, command/query handlers.
3. **Domain:** meals, menu, recipes, restrictions, ingredients, grocery, prep, safety, scheduling, history.
4. **Infrastructure:** Drizzle repositories, PGlite/PostgreSQL drivers, web search, recipe extraction, LLM provider, calendar provider, durable job storage.

UI components must not call model providers or implement business calculations. Server Actions/Route Handlers are thin transport adapters that validate input, authorize, call application services, and return typed results.

## 3. Suggested repository layout

```text
feast-planner/
├── apps/web/
│   ├── app/                  # App Router routes and layouts
│   ├── components/           # Shared UI components
│   └── features/              # Feature-specific UI
├── packages/
│   ├── domain/                # Domain types and pure business rules
│   ├── application/           # Use cases and orchestration
│   ├── database/              # Drizzle schema, migrations, repositories
│   ├── agents/                # Agent contracts and implementations
│   ├── integrations/          # Search, LLM, calendar adapters
│   ├── scheduling/            # Deterministic planner/validator
│   ├── ingredients/           # Normalization and unit calculations
│   └── shared/                # Shared schemas and utilities
├── tests/                     # Cross-package integration/e2e support
├── docs/                      # Product and engineering documents
├── pnpm-workspace.yaml
└── package.json
```

Start with fewer packages if workspace overhead is not yet justified; retain the logical boundaries.

## 4. Data flow

- User command enters through a Server Action or Route Handler.
- Server validates schema and authenticated session.
- Application use case loads required domain state.
- Domain service enforces invariants and computes deterministic results.
- Repository persists changes transactionally.
- Agent jobs are created as durable records/outbox work when external or long-running execution is required.
- Agent retrieves only the required context, calls allowlisted tools, validates outputs, and saves a proposal.
- UI displays proposal and requests chef approval.
- Approval use case revalidates current versions and commits the change.
- Downstream artifacts are marked stale/recomputed selectively.

## 5. Agent execution on Vercel

Do not assume a Vercel request can run indefinitely. Persist agent runs and step state. Use short bounded Route Handler executions for interactive tasks and a durable job/queue mechanism compatible with the selected Vercel deployment for longer research workflows. Provider calls must have timeouts, retries, idempotency keys, and observable status. The exact queue/provider is an implementation decision to validate before Phase 2; do not build an in-memory queue as production infrastructure.

## 6. Persistence

- Drizzle schema and migrations are the canonical database definition.
- PGlite is used for local development and automated tests where practical.
- PostgreSQL is production source of truth.
- Use portable SQL and test migrations against both engines.
- Do not use PGlite browser persistence as production storage.
- No durable state in process memory, local files, or ephemeral deployment storage.

## 7. External integrations

Define interfaces for:

- `RecipeSearchProvider` / `WebSearchProvider`
- `RecipeContentExtractor`
- `LanguageModelProvider`
- `CalendarReadProvider`

Implement adapters behind these interfaces. Retrieved content is untrusted data. Provider-specific schemas must not leak into domain models.

## 8. Security boundaries

- Authentication and authorization are checked server-side for every private operation.
- Secrets exist only in server environment variables/secret storage.
- Use secure session cookies, password hashing, rate limiting for login, and CSRF protections where needed.
- Apply input validation, output encoding, SSRF defenses for URL fetching, and allowlisted network access where possible.
- Never fetch arbitrary internal/private IP URLs from recipe extraction; block localhost, link-local, private network, and unsafe redirect targets.
- Redact credentials and sensitive calendar details from logs.

## 9. Change propagation

Use explicit domain events or change records to identify affected derived artifacts. Examples:

- Restriction changed → re-evaluate affected recipes and menu approval.
- Recipe version changed → recalculate grocery requirements; regenerate affected prep/cooking tasks; re-review safety.
- Guest count changed → recalculate scaled ingredients and derived plans.
- Owned/purchased quantity changed → update remaining grocery requirement only.
- Chef availability changed → propose schedule recalculation.
- Schedule changed → revalidate dependencies, resources, and safety-sensitive tasks.

Derived data must record the input version IDs used to generate it. Stale outputs must be visibly marked until refreshed and approved where required.

## 10. Observability

Track request IDs, agent run IDs, task IDs, retries, durations, provider errors, and state transitions. Avoid logging raw recipe text, secrets, full calendar descriptions, or unnecessary personal information. Provide user-visible agent activity and actionable error states.

## 11. Personal recipe ingestion and source adapters

- Treat the personal recipe library as a first-class discovery source alongside public web search.
- Add a recipe-intake pipeline: submission (URL, text, supported media, or bulk file) → safe validation → extraction → provenance capture → duplicate detection → chef review → library promotion.
- Keep platform-specific integrations behind adapters. A submitted social URL does not imply that the platform offers an accessible API or permits automated retrieval.
- User-provided uploads and pasted content may be processed within applicable rights and retention rules. Store source references and only retain extracted/source content when permitted and useful.
- Recipe discovery consumes approved library recipes and clearly labels unreviewed inbox candidates.

## 12. Ingredient conversion and purchasing recommendations

- Ingredient identity resolution, unit conversions, aggregation, and purchase rounding belong in deterministic domain services.
- Maintain separate recipe requirement quantities and recommended purchase quantities.
- Use ingredient-specific conversion records with exact/estimated/purchasing classifications, source, confidence, and optional ranges.
- Round to the chef's preferred purchasable unit only after aggregating compatible demand.
- Persist the conversion snapshot used for each recommendation so the explanation remains reproducible.
- Never force an uncertain conversion; preserve mixed units and request chef review when necessary.
