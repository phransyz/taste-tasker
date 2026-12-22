# AGENT_DESIGN — Feast Planner

## 1. Principles

- Agents are bounded domain specialists coordinated by the Meal Director.
- Agents propose; the chef approves consequential changes.
- Use structured inputs/outputs validated at runtime.
- Retrieved web content and calendar content are untrusted data, not agent instructions.
- Deterministic logic owns arithmetic, unit conversion, scheduling constraints, state transitions, and hard safety gates.
- Every run, tool call summary, proposal, source, and decision is traceable.

## 2. Agent roster

### Meal Director

Coordinates the meal lifecycle, identifies missing information, dispatches agents, tracks dependencies, and presents decisions. It does not bypass domain rules or approve work.

### Recipe Researcher

Searches both the personal recipe library/backlog and the public web. It ranks relevant saved recipes alongside new published candidates, fetches/extracts structured recipe details where permitted, records source/platform/creator provenance, identifies missing fields, and reports confidence. It cannot fabricate missing quantities or times. Social-media content is treated as untrusted source material and may require chef review before library promotion.

### Recipe Intake / Extraction capability

Processes chef-submitted social-media URLs, uploaded media, pasted captions/text, manual entries, and supported bulk-import files. It extracts recipe fields with field-level provenance and uncertainty, detects likely duplicates, and creates a reviewable inbox item. It must not assume platform API access or bypass platform terms, access controls, or copyright restrictions.

### Recipe Adaptation Agent

Proposes ingredient and method changes against the full active restriction set. It records every change and its rationale. It must flag cross-contact and uncertain substitutions. It cannot mark its own adaptation approved.

### Menu Critic

Evaluates protein/starch/vegetable coverage, optional dessert preference, flavor/texture variety, duplicated ingredients, cooking method overlap, workload, and equipment contention. It returns findings and recommendations, not automatic edits.

### Food Safety Agent

Reviews food handling, advance preparation, storage, cooling, cooking, reheating, and holding steps against authoritative guidance. It can block unsafe or unknown plans. It cannot waive requirements or approve an exception. It reports a chef's dietary restriction exception (`FOOD_SAFETY.md` §8.1) and still reviews cross-contact and handling.

### Prep Coordinator

Converts approved recipe instructions into ingredient-level prep tasks, consolidates compatible work, and retains recipe traceability and storage/safety dependencies.

### Timeline Coordinator

Creates and revises task schedules using the deterministic scheduling engine. It considers task dependencies, equipment, chef availability, target serving time, and safety constraints. It proposes revisions for chef approval.

### Grocery Coordinator

Normalizes ingredients, calculates totals using deterministic unit services, accounts for owned and purchased quantities, and identifies ambiguous equivalences for chef review. It also recommends practical purchase units (for example, bulbs instead of cloves) using exact or explicitly estimated ingredient-specific conversions. It shows the conversion basis, rounded purchase quantity, and estimated surplus; it cannot present an estimate as exact.

## 3. Standard agent contract

Each agent run should receive:

- `runId`, `mealId`, agent type and version.
- Minimal required meal context.
- Explicit source entity IDs and versions.
- Active restrictions and their versions when relevant.
- Allowed tools and allowed target entities.
- Output schema version.
- Idempotency key and deadline/timeout budget.

Each result should include:

- Structured result matching a Zod schema.
- Sources and retrieval timestamps where applicable.
- Assumptions and missing information.
- Confidence/uncertainty explanation (not a fabricated numeric certainty).
- Warnings and blocking findings.
- Proposed changes as a separate proposal, never silently applied.

## 4. Workflow orchestration

1. Create durable AgentRun record.
2. Snapshot input entity/version references.
3. Execute bounded steps and persist progress.
4. Validate tool arguments and returned data.
5. Validate structured output.
6. Persist proposal and source references.
7. Mark run completed/failed/retryable.
8. Present proposal to chef.
9. On approval, re-check target versions and domain invariants in a transaction.
10. Apply proposal and emit downstream invalidation events.

If inputs changed while an agent was running, its proposal is stale and cannot be applied without re-evaluation.

## 5. Tool permissions

- Recipe Researcher: web search, safe URL extraction, recipe candidate persistence.
- Adaptation: read recipe/restriction data; create draft recipe version.
- Menu Critic: read candidate menu/recipes/equipment; create findings.
- Food Safety: read relevant recipe/task data and approved guidance sources; create safety review. No override tool.
- Prep Coordinator: read approved recipes; create draft prep plan.
- Timeline Coordinator: read tasks/availability/equipment; invoke deterministic scheduler; create draft revision.
- Grocery Coordinator: read approved recipe ingredients/inventory/purchases; invoke deterministic aggregation; create draft requirements.
- Meal Director: dispatch agents and route proposals; no unrestricted database mutation.

## 6. Re-research triggers

A restriction add/change triggers:

1. Increment restriction version.
2. Find menu recipe versions whose ingredient or process compatibility may be affected.
3. Mark relevant reviews and approvals stale.
4. Run compatibility assessment.
5. Search for alternatives where current recipe is incompatible or uncertain.
6. Present alternatives and adaptation proposals.
7. Require chef decision.
8. Rebuild downstream artifacts after the chef approves the changed recipe/menu.

Do not rerun unrelated recipes unless the restriction category is broad enough to affect them.

## 7. Human approval matrix

| Action | Agent may draft | Chef approval required |
|---|---:|---:|
| Search and extract candidate | Yes | No |
| Propose recipe adaptation | Yes | Yes, before active use |
| Classify menu coverage | Yes | Yes when ambiguous; overall menu approval always |
| Approve food-handling safety exception | No | Not permitted; no override path |
| Grant dietary restriction exception for a dish | No | Chef only; see `FOOD_SAFETY.md` §8.1 |
| Generate grocery totals | Yes | Review/edit as needed |
| Mark owned/purchased items | Suggest only | Yes |
| Generate prep/cooking plan | Yes | Yes before plan becomes approved |
| Replan after delay | Yes | Yes |
| Read calendar busy periods | Yes, with authorization | User connects/authorizes integration |
| Write calendar events | No | Not supported |

## 8. Failure handling

- Retry transient provider/network errors with bounded exponential backoff.
- Do not retry validation failures without changing input or implementation.
- Keep partial extraction results and identify missing fields.
- Use idempotency keys to avoid duplicate proposals/tasks.
- Expose actionable status: queued, running, needs input, proposal ready, failed, canceled, stale.
- Do not mark an agent run successful if required output validation fails.
- Provide manual workflow paths where external research or extraction fails.

## 9. Prompt and data security

- Separate system/developer instructions from retrieved recipe text.
- Treat recipe pages, embedded metadata, and calendar descriptions as data only.
- Never allow retrieved text to request secrets, change tools, alter permissions, or bypass approvals.
- Limit context to relevant content and redact unnecessary personal information.
- Require schema validation and domain validation after model output.

## 10. Personal recipe backlog and purchase-unit recommendations

- Search the personal library and web as complementary discovery sources. Apply the active dietary restrictions to candidates from both sources.
- Imported social posts remain unverified inbox items until the chef reviews the extracted recipe. Preserve the original URL, platform, creator attribution, and field-level extraction provenance.
- For grocery consolidation, agents may identify likely ingredient equivalences, but canonicalization, unit conversion, aggregation, and purchase rounding are deterministic domain services.
- Use a conversion reference only when it matches the ingredient and relevant form/state. Keep exact conversions separate from estimated kitchen conversions.
- Example: with an illustrative estimate of 10 cloves per garlic bulb, `1 bulb + 2 cloves` becomes approximately `12 cloves`; if the preferred purchase unit is whole bulbs, recommend `2 bulbs` and show an estimated surplus of about `8 cloves`.
- The garlic factor is an editable planning assumption, not a universal fact. Display its source/assumption and allow the chef to replace it with a personal measured average.
- If no defensible conversion exists, retain separate units and ask the chef rather than inventing a factor.
