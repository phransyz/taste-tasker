# TESTING — Feast Planner

## 1. Strategy

Use a testing pyramid:

- Unit tests for domain rules, unit conversion, aggregation, dependency graphs, schedule feasibility, state transitions, and validation.
- Integration tests for repositories, transactions, migrations, agent orchestration, and provider adapters.
- End-to-end tests for chef workflows in the browser.
- Contract tests for LLM/search/calendar adapters and structured agent outputs.
- Security tests for authentication, authorization, URL fetching, prompt injection, and secret handling.

## 2. Database compatibility

- Run schema migrations against PGlite and PostgreSQL in CI or a dedicated compatibility job.
- Test indexes, foreign keys, constraints, transactions, decimal quantities, timezone timestamps, JSON columns, and query behavior.
- Use PostgreSQL integration tests for production-specific behavior.
- Do not assume PGlite success proves production compatibility.

## 3. Domain unit tests

### Meal/menu

- Required protein, starch, vegetable coverage.
- One item can cover multiple categories.
- Dessert preference must be explicitly represented.
- Restriction changes invalidate affected reviews and approvals.
- Only the chef can grant a restriction exception; it covers one dish, goes stale on change, and is not copied on duplication.
- Import batch size defaults to 10 and cannot exceed 50.
- Recipe version changes invalidate only affected downstream artifacts.

### Recipes

- Original source remains unchanged after adaptation.
- Adapted and AI-created recipes are correctly labeled.
- Scaling preserves unit and yield semantics.
- Missing source data is represented as unknown, not invented.
- Personal library and public web candidates are both considered during discovery.
- Social-media intake preserves source URL/platform/creator and distinguishes source-explicit, chef-entered, inferred, and missing fields.
- Incomplete or inaccessible social posts fall back to manual correction; bulk import reports invalid rows and duplicate candidates without overwriting recipes.

### Ingredients/grocery

- Alias normalization for known equivalent ingredients.
- No merge across incompatible forms or preparation states.
- Unit conversion dimension validation.
- Ingredient-specific volume/mass conversion requires an approved factor.
- Exact and estimated conversions remain distinguishable in domain results and UI.
- Purchase-unit rounding occurs after compatible demand is aggregated.
- Garlic fixture: `1 bulb + 2 cloves` with illustrative `10 cloves/bulb` factor becomes approximately `12 cloves`, recommends `2 bulbs`, and shows approximately `8 cloves` surplus.
- Conversion source/snapshot and chef overrides persist; unknown conversions are not guessed.
- Required/owned/purchased/remaining calculations.
- Recalculation preserves inventory and purchase history.

### Prep/safety

- Compatible prep tasks consolidate; incompatible tasks remain separate.
- Every advance-preparation task requires a review.
- Unknown/rejected safety state blocks approval.
- Changed task timing invalidates the relevant review.

### Scheduling

- Dependency cycle detection.
- Finish-to-start, start-to-start, finish-to-finish and lag behavior.
- Resource capacity and equipment conflicts.
- Availability windows.
- Timezone and daylight-saving behavior.
- Completed task immutability during replanning.
- Safety constraints remain hard constraints.

## 4. Agent tests

- Validate every agent input/output schema.
- Reject malformed or out-of-scope tool calls.
- Treat retrieved prompt-injection text as untrusted content.
- Verify agent proposals cannot apply to stale target versions.
- Verify idempotent retries do not create duplicate proposals/tasks.
- Verify agents cannot approve menu/safety decisions outside their permission matrix.
- Verify missing sources and uncertain extraction are surfaced.
- Use deterministic fixtures/mocked providers; do not depend on live LLM output for ordinary CI.

## 5. Security tests

- Unauthenticated users cannot access protected pages or mutations.
- Session cookie flags, expiry, revocation, and password verification.
- Login rate limiting.
- Server-side authorization on every mutation.
- CSRF protections for cookie-authenticated state changes as applicable.
- SSRF protection: block localhost, private/link-local IPs, unsafe redirects, unsupported schemes, and DNS rebinding patterns in recipe URL fetches.
- Secrets never appear in client bundles or logs.
- Calendar integration has read-only scopes and no write methods.

## 6. End-to-end acceptance scenarios

1. Create a future meal with date, serving time, and guest count.
2. Set dessert to wanted/not wanted after the app asks.
3. Research published recipes and add an AI-created candidate with explicit labeling.
4. Build menu coverage across protein, starch, and vegetable.
5. Add a strict ingredient exclusion and verify affected recipes are re-researched.
6. Adapt a recipe, compare it with the original, and approve the new version.
7. Approve the complete menu.
8. Generate grocery requirements and consolidate compatible ingredients.
9. Record some quantities as owned and some as partially purchased.
10. Verify remaining grocery quantities.
11. Generate prep tasks and confirm compatible repeated preparation is batched.
12. Verify all advance-preparation tasks have current safety reviews.
13. Generate a multi-day cooking Gantt schedule.
14. Mark tasks in progress/completed and record actual times.
15. Report a delay and inspect the proposed revised schedule.
16. Verify safety constraints cannot be bypassed by the revised schedule.
17. Approve a safe revision and retain the previous schedule in history.
18. Complete the meal and duplicate it; verify new plan state is independent.
19. Connect a read-only calendar and verify busy windows inform scheduling without calendar writes.

## 7. Test data and fixtures

Create synthetic meals and recipes covering:

- A dish satisfying protein and starch.
- A dish satisfying vegetable and starch.
- Multiple recipes sharing an ingredient in compatible and incompatible forms.
- Different units and ingredient-specific density conversion.
- Strict allergy and non-allergy preferences.
- Recipe extraction with missing quantities/time.
- Make-ahead tasks with approved, conditional, rejected, and unknown safety outcomes.
- Single oven and multiple simultaneous tasks.
- Chef availability gaps and late-running scenarios.
- Daylight-saving boundary.

Fixtures must not be presented as real recipe or safety sources.

## 8. Release gates

A phase cannot be considered complete until formatting, lint, typecheck, relevant unit/integration tests, migration tests, and production build pass. Safety-critical and data-integrity changes require targeted regression tests. Full release requires end-to-end acceptance scenarios and security review.

## 9. Recipe backlog and purchasing acceptance tests

- Import a social-media URL and verify safe-fetch restrictions, attribution, and extraction status.
- Import a screenshot or pasted caption and verify uncertain/missing fields are visibly identified.
- Verify no source field is silently fabricated and the chef must review before library promotion.
- Bulk-import a valid and invalid mixed file; verify row-level errors and duplicate warnings.
- Verify a dietary restriction change searches both the personal library and public web sources.
- Verify ingredient purchase recommendations preserve original recipe units and show conversion assumptions, confidence, purchase rounding, and estimated surplus.
