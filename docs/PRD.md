# PRD — Feast Planner

## 1. Product summary

Feast Planner is a personal, AI-assisted meal planning and kitchen operations application. It helps one chef plan a special meal for a target date, research and customize recipes, assemble a balanced menu, and generate coordinated grocery, mise-en-place, and cooking plans. Specialized agents perform research and analysis while the chef retains approval authority.

## 2. Goals

- Turn a meal idea into an approved menu with reliable recipe provenance.
- Account for dietary restrictions and preferences throughout research and execution.
- Ensure menu coverage of protein, starch, and vegetable; allow a dish to cover multiple categories.
- Ask whether dessert is wanted; dessert is never assumed mandatory.
- Produce one consolidated grocery list that accounts for owned and purchased quantities.
- Generate an ingredient-oriented prep timeline and a task-oriented cooking timeline.
- Support advance preparation over multiple days with mandatory safety review.
- Replan when the chef is delayed or unavailable without violating dependencies or safety rules.
- Preserve meal history and enable safe duplication/reuse.

## 3. Non-goals for initial product

- Multi-user collaboration, roles, or commercial kitchen operations.
- Calendar writes, event creation, or calendar modification.
- Automatic grocery ordering, payment, or delivery checkout.
- Autonomous menu approval or autonomous safety exceptions.
- Nutrition/medical diagnosis or guarantees that a meal is safe for a person with an allergy.
- Fully automatic extraction of every recipe site; unsupported pages may require chef-assisted entry.
- Real-time IoT integration with ovens, thermometers, or appliances.

## 4. Primary user and operating assumptions

- One personal chef/household user.
- Desktop is the primary planning environment; tablet/mobile is important during shopping and cooking.
- The chef may plan weeks ahead and prepare components several days before serving.
- Calendar connection is optional and read-only. Manual obligations remain available.
- The app is deployed on Vercel with persistent PostgreSQL; local development uses PGlite.

## 5. Meal setup

A meal includes name, occasion, target date, serving time/time zone, guest count, notes/theme, equipment, dietary restrictions/preferences, chef availability/obligations, and dessert preference. The app must support editing these details and identify downstream artifacts affected by a change.

## 6. Menu and recipe requirements

### Required menu coverage

- Protein, starch, and vegetable must all be accounted for before menu approval.
- Menu items can satisfy more than one category when supported by structured ingredient analysis and chef confirmation where ambiguous.
- Optional categories include appetizer, salad, sauce/condiment, bread, beverage, and dessert.
- The app must explicitly ask whether dessert is desired.

### Recipe discovery and personal recipe backlog

- Search the web for published recipes using dish, ingredients, occasion, method, restrictions, equipment, yield, time, and flavor preferences.
- Search the chef's personal recipe library/backlog as an additional discovery source. Library results and web results should be compared together, not treated as mutually exclusive.
- Support seeding the library from individual social-media URLs, uploaded screenshots/images or video files, pasted recipe text/captions, manual entry, and validated bulk imports (CSV/JSON where a documented template is provided).
- Record the originating platform, post URL, creator/account when available, source title, retrieval/import date, and source type. Preserve attribution and source provenance when a recipe is reused.
- Support a recipe intake/review queue so imported candidates can be corrected and verified before becoming trusted library recipes.
- Recipe catalog imports include a chef review phase. New and updated records wait in the review queue; nothing is added to or changed in the library until the chef approves it. The catalog grows weekly, so never assume a fixed record count.
- The chef approves imports in batches. Batch size is a chef setting: default 10, maximum 50.
- Published recipes are preferred. AI-created recipes are allowed but must be clearly labeled.
- Capture ingredients, quantities, units, method, yield, preparation time, cook time, equipment, and notes when available.
- Distinguish facts explicitly present in the source from chef-provided details, agent inferences, and missing information. Never silently invent quantities, temperatures, or cooking instructions.
- Social-media extraction may be incomplete or unsupported. Provide manual correction/entry and do not assume universal platform API or video-transcription access.
- Respect platform/site terms, copyright, and user permissions. Store source references and only retain full source media/text when permitted and necessary; attribute creators where possible.

### Adaptation and restrictions

- Preserve original source content separately from adapted versions.
- Record each adaptation, rationale, affected ingredients/steps, and review status.
- Restrictions distinguish allergy, strict exclusion, dietary pattern, preference, and equipment/process constraints.
- Support severity/strictness, cross-contact concern, and whether substitutions are allowed.
- Adding/changing a restriction triggers re-evaluation and fresh web research for affected recipes, plus alternatives where necessary.
- Affected approvals become stale until the chef reviews the new assessment.
- The chef may grant a per-dish exception to a dietary restriction (`FOOD_SAFETY.md` §8.1).

### Menu approval

- Chef approves each menu item/recipe version and the overall menu.
- Changes to an approved recipe create a new version and identify affected grocery/prep/cooking/safety artifacts.
- Agent recommendations never silently replace an approved item.

## 7. Grocery requirements

- Aggregate ingredients across approved recipe versions and serving quantities.
- Normalize aliases and units only when equivalence is defensible.
- Preserve ingredient form, variety, preparation state, and recipe-level traceability.
- Track required, owned, and purchased quantities separately.
- Derive remaining quantity as `max(0, required - owned - purchased)` after compatible unit conversion.
- Support not purchased, partially purchased, and fully purchased states.
- Support category/store grouping, notes, substitutions, and manual adjustments with audit history.
- Recalculate on recipe, yield, guest count, or inventory changes without discarding purchase/owned records.
- Distinguish recipe-required units from practical purchase units. Where reliable conversion data exists, recommend a purchasable unit and round purchase quantities up to whole packages/items.
- Consolidate compatible quantities expressed in different units. Example: `1 bulb garlic + 2 cloves` may be represented as an estimated 12 cloves using a configurable illustrative assumption of 10 cloves per bulb, with a recommendation to buy 2 bulbs.
- Show the original quantities, normalized equivalent, conversion assumption/source, recommended purchase quantity, and estimated surplus. Never hide that an ingredient-specific conversion is approximate.
- Maintain ingredient-specific conversion references with source, confidence, expected range where useful, and optional chef-confirmed override. Exact unit conversions must remain distinct from estimated kitchen conversions.
- Do not infer universal volume-to-mass or count-to-weight conversions. If the ingredient, variety, size, preparation state, or conversion confidence is ambiguous, show the unconverted quantities and ask the chef to resolve or accept an estimate.
- Allow the chef to choose a preferred purchase unit (for example, bulbs instead of cloves) and override the recommendation without changing recipe quantities.

## 8. Prep Timeline requirements

- Generate mise-en-place tasks from approved recipes.
- Include wash, peel, cut, measure, portion, mix, marinate, sauce/component preparation, container, label, and storage steps as applicable.
- Consolidate compatible repeated work across recipes while preserving distinct preparation states and food-safety constraints.
- Show quantities, source recipes, required-by time, storage conditions, task owner (initially chef), and status.
- Support tasks days ahead, actual completion, notes, and safety status.

## 9. Cooking Timeline requirements

- Provide an interactive Gantt-style view spanning days before the meal through serving.
- Model active work, unattended cooking, waiting, resting, cooling, reheating, and holding separately.
- Model dependencies, durations, resources/equipment, availability windows, target serving time, and buffers.
- Track planned and actual start/end, progress, and completion.
- Support drag/drop or explicit edits as proposed changes; validate before approval.
- When the chef reports a delay, generate a revised plan, explain impacted tasks and serving-time impact, check resource conflicts, and re-run relevant safety reviews.
- Preserve prior schedules and revisions.

### Kitchen tools in the cooking feature

Cook Mode, Scaler, Converter, Use It Up, and Cook Together are in scope as part of the cooking feature. Specs: `docs/features/`. Where a spec conflicts with safety or data rules, those rules win. In particular, Cook Together's assumed time for untimed steps must be labelled as an estimate, and its timeline is not a safety-approved schedule.

## 10. Food safety requirements

- Every task involving advance preparation, storage, cooling, cooking, reheating, or holding receives a safety review.
- Review outcomes: approved, conditional, rejected, needs-review.
- Safety findings include rationale, conditions, authoritative sources, review date, and affected task/version.
- Unknown safety information is not approved.
- Hard safety constraints cannot be overridden by timeline optimization or chef convenience.
- The app does not provide medical advice or guarantee absence of allergens/cross-contact.

## 11. Agents and autonomy

Agents: Meal Director, Recipe Researcher, Recipe Adaptation, Menu Critic, Food Safety, Prep Coordinator, Timeline Coordinator, Grocery Coordinator.

Agents may research, extract, compare, calculate via deterministic services, draft, and recommend. Chef approval is required for menu approval, adaptations becoming active, overall menu approval, schedule revisions, and any consequential plan change. No agent can approve a safety exception. All runs and decisions are auditable.

## 12. Calendar

- Optional read-only calendar integration.
- Use event busy windows to inform availability and scheduling.
- Manual availability entry is supported whether or not calendar is connected.
- Never write calendar events or modify/delete existing events.
- Treat event descriptions as untrusted input; minimize retained calendar data.

## 13. Meal history and reuse

- Completed meals remain searchable and viewable.
- Duplicate meal creates a new meal with copied selected menu/recipe versions and settings, but fresh approvals, grocery state, prep tasks, cooking tasks, and schedule.
- Historical meal remains immutable except for explicit annotations/corrections with audit history.
- Recipe library entries can be reused independently of a meal.

## 14. Main navigation and views

- Dashboard
- My Meals
- Recipe Library
- Grocery & Inventory
- Kitchen Schedule
- Settings & Integrations

Meal workspace tabs: Overview, Menu, Recipes, Grocery List, Prep Timeline, Cooking Timeline, Agent Activity, History.

## 15. Non-functional requirements

- Secure local single-user authentication and protected server operations.
- Persistent PostgreSQL in production; PGlite local/test parity.
- Responsive and accessible interface; kitchen execution optimized for touch.
- Agent execution must be durable/retryable; no reliance on ephemeral server memory.
- Strong typing, runtime validation, auditability, and data export.
- Minimize external API costs through caching, scoped reruns, and deterministic calculations.
- Avoid logging secrets, session data, or unnecessary personal/calendar/meal content.

## 16. Release acceptance criteria

A chef can create a future meal, research recipes, add restrictions and trigger fresh research, adapt and approve recipes, satisfy required menu coverage, generate consolidated grocery/prep/cooking plans, track owned and purchased quantities, receive safety reviews for advance preparation, execute the Gantt schedule, report delays and approve a safe revision, and duplicate a completed meal without altering its history.
