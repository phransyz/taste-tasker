# SCHEDULING — Prep and Cooking Timeline Specification

## 1. Purpose

Provide two coordinated operational views:

- **Prep Timeline:** ingredient-level mise-en-place and advance-preparation tasks.
- **Cooking Timeline:** Gantt-style schedule of all cooking, handling, waiting, and serving tasks across the meal lifecycle.

Both are derived from approved recipe versions, meal settings, availability, equipment, and food-safety reviews.

## 2. Task model

A scheduled task includes:

- Stable task ID and task type.
- Meal and optional menu item/recipe/ingredient references.
- Title and actionable instructions.
- Planned start/end and duration.
- Actual start/end.
- Active effort duration and elapsed duration where different.
- Status (`not_started | ready | in_progress | blocked | completed | skipped`).
- Dependencies and lag.
- Required equipment/resource and capacity.
- Chef availability constraints.
- Safety review and conditions.
- Source recipe/task version references.
- Notes and audit history.

Task types include active work, unattended cooking, wait, rest, cool, reheat, hold, serve, and ingredient preparation.

## 3. Prep Timeline

Generate tasks from approved recipe instructions. Include washing, peeling, cutting, measuring, portioning, mixing, marinating, sauces/components, containers, labeling, and storage when relevant.

Consolidate compatible work across recipes only when ingredient identity, form, preparation state, timing, and safety handling are compatible. Keep recipe-level quantity contributions visible. For example, aggregate diced onion quantities only if the recipes call for compatible onion form and preparation. Do not combine raw garnish preparation with cooked sauce prep if the handling or timing differs.

Each prep task shows required quantity, recipes served, due time, storage instruction, safety state, and completion control.

## 4. Cooking Timeline and Gantt

- Horizontal time axis spanning days before the target meal through service.
- Group tasks by menu item or operational stage.
- Support day/hour zoom, scroll, and current-time marker.
- Show dependencies, parallel tasks, resource conflicts, status, safety state, planned vs actual timing.
- Distinguish hands-on effort from elapsed unattended time.
- Show serving deadline and buffers.
- Provide task detail drawer with instructions, ingredients, equipment, safety conditions, and source references.
- Support keyboard-accessible rescheduling controls in addition to drag-and-drop.

## 5. Deterministic scheduling engine

The scheduling engine is a pure TypeScript service. The LLM may translate a natural-language request into a proposed constraint/change, but the engine performs all scheduling and validation.

Inputs:

- Task durations and earliest/latest windows.
- Dependency graph and lag.
- Chef availability windows.
- Equipment/resource capacity and availability.
- Target serving time.
- Safety constraints and required intervals.
- Existing fixed commitments and completed task actuals.
- User preferences such as earliest start or preferred work blocks.

Outputs:

- Proposed task start/end times.
- Critical path and slack where calculable.
- Conflicts and unscheduled tasks.
- Serving-time feasibility.
- Safety validation result.
- Explanation of changes from prior schedule.

## 6. Dependency rules

Support at minimum finish-to-start, start-to-start, and finish-to-finish dependencies with lag. Detect cycles before scheduling. Completed tasks with actual times are fixed facts unless the chef explicitly corrects them. Do not move a completed task automatically.

## 7. Equipment constraints

Represent equipment as resources with capacity. A single oven may support multiple tasks only when simultaneous use is physically compatible and temperature/space constraints are satisfied. The first release may use simple exclusive or fixed-capacity resources with explicit chef-confirmed compatibility; do not assume all oven tasks can overlap.

## 8. Late-running replanning

When the chef reports a delay or actual progress differs from plan:

1. Record actual status/time or delay event.
2. Freeze completed tasks and preserve in-progress task constraints.
3. Identify downstream affected tasks.
4. Recalculate earliest feasible times using dependencies, availability, resources, and target serving time.
5. Identify tasks that can safely run in parallel.
6. Preserve all minimum process durations and safety windows.
7. Re-run safety review for affected tasks.
8. Show revised serving time, conflicts, trade-offs, and changed tasks.
9. Require chef approval before committing the revision.

If the original serving time is no longer feasible, say so plainly and offer safe alternatives; never hide a safety violation to meet the target.

## 9. Revision model

Every approved schedule is a revision snapshot. A new proposal references the previous revision and includes a reason (`chef_delay | availability_change | recipe_change | equipment_conflict | manual_edit | other`). Keep original planned times and actual times separately. Rejected proposals remain in history but do not replace the active schedule.

## 10. Time handling

Store timestamps with timezone awareness. Meal has an explicit IANA timezone. Handle daylight-saving transitions and display local meal time. Durations are elapsed minutes unless a task explicitly models a wall-clock window. Avoid ambiguous date-only timestamps for timed cooking tasks.

## 11. Validation

Reject cyclic dependencies, negative durations, impossible resource allocation, availability conflicts, missing safety approvals, violated safety windows, and tasks scheduled after required-by deadlines unless the chef accepts a later serving plan. All warnings must be actionable.
