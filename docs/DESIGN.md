# DESIGN — Feast Planner UX and Interaction Specification

## 1. Product experience

Feast Planner should feel like a calm, capable kitchen planning workspace. Planning is information-rich; execution is glanceable and touch-friendly. The chef should always understand what is decided, what is proposed, what is blocked, and what needs attention.

## 2. Navigation

Primary navigation:

- Dashboard
- My Meals
- Recipe Library
- Grocery & Inventory
- Kitchen Schedule
- Settings & Integrations

Meal workspace tabs:

- Overview
- Menu
- Recipes
- Grocery List
- Prep Timeline
- Cooking Timeline
- Agent Activity
- History

## 3. Dashboard

Show upcoming meals, target dates, menu readiness, pending approvals, shopping progress, upcoming prep tasks, schedule readiness, and blocking safety warnings. Provide a clear create-meal action. Avoid presenting all agent activity as noise; surface exceptions and decisions.

## 4. Meal creation

Use a short guided flow for essential information: meal name/occasion, target date and serving time, guest count, dietary restrictions/preferences, equipment, chef availability, and dessert preference. Allow incomplete drafts when possible. Ask only for information needed to proceed to the next step.

## 5. Menu workspace

- Show category coverage for protein, starch, and vegetable.
- Clearly show when one dish covers multiple categories and why.
- Provide separate candidate, research, adaptation, and approved states.
- Recipe cards show source, author, yield, prep/cook time, restrictions assessment, and review warnings.
- Original and adapted recipe versions must be visually distinguishable and easy to compare.
- Make dessert preference explicit: undecided, wanted, or not wanted.
- Display unresolved restrictions and stale approvals prominently.
- Let the chef grant or revoke a dietary restriction exception on a dish, and label that dish clearly.

## 6. Recipe detail

Show source attribution and original recipe data separately from the adapted version. Provide ingredient and instruction comparison, revision notes, scaling, and approval controls. Mark AI-created recipes clearly. Do not imply a web source has endorsed an adaptation.

## 7. Grocery workspace

Provide consolidated, category, and store views. Each row shows required, owned, purchased, and remaining quantities. Support partial quantities and units. Include source recipe drill-down. Keep owned and purchased records separate. Use accessible checkboxes/buttons and large touch targets.

When useful, show a separate purchase recommendation alongside the recipe requirement. Example: `1 garlic bulb + 2 cloves` → `about 12 cloves` using the displayed estimate `about 10 cloves/bulb` → recommend `2 bulbs`. Show the estimated surplus and clearly label the conversion as approximate. Allow the chef to select a preferred purchase unit, edit the conversion assumption, or dismiss the recommendation. Never replace the recipe's original units with the purchase estimate.

If conversion confidence is low or the ingredient form/size is ambiguous, show the original quantities separately and request chef review instead of presenting a false total.

## 8. Prep Timeline

Group by day and preparation area or ingredient category. Show task due date, quantity, recipe references, storage instructions, safety status, and completion. Make consolidated prep tasks expandable to show contributing recipes. Distinguish prep tasks that can be batched from tasks that must remain separate.

## 9. Cooking Timeline

- Gantt is the primary planning view.
- Include day/hour zoom and a list/table alternative for accessibility and small screens.
- Show planned vs actual, dependencies, equipment, active/passive time, and safety status.
- Dragging a task creates a draft revision, not an immediate commit.
- Provide explicit “Recalculate” and “Review proposed changes” actions.
- Mobile execution view prioritizes current/next tasks, large completion controls, concise instructions, and blocking safety warnings.

## 10. Agent Activity

Show agent name, purpose, status, input versions, sources, result summary, uncertainty, warnings, and pending proposal. Provide approve/reject/request-changes controls only where allowed. Never offer a safety override control.

## 11. Status language

Use explicit text labels in addition to color:

- Draft
- Researching
- Pending approval
- Approved
- Stale — review required
- Blocked
- In progress
- Completed
- Rejected
- Needs review

Safety status must be visually prominent and accessible. Do not use color alone.

## 12. Visual and interaction principles

- Desktop-first for planning; responsive tablet/mobile execution.
- Use consistent spacing, clear typography, restrained color, and strong information hierarchy.
- Prefer progressive disclosure for detailed recipe/safety data.
- Preserve context when navigating between menu, grocery, prep, and cooking views.
- Show why a quantity or schedule item changed.
- Confirm destructive actions and preserve history.
- Support keyboard navigation, screen readers, visible focus, reduced motion, and sufficient contrast.
- Avoid tiny controls, dense mobile tables, and interactions that require precise dragging.

## 13. Empty, loading, and error states

Explain what is missing and what action is possible. Agent research should show progress and allow safe cancellation/retry. Partial extraction must be labeled partial. Failed integrations should not erase manually entered data. Stale derived plans must be clearly marked rather than silently shown as current.

## 14. Personal recipe intake and library

- Provide a Recipe Inbox for submitted social-media links, uploaded screenshots/media, pasted recipe text, manual entries, and supported bulk imports.
- Display platform, creator, original post URL, import date, extraction status, and missing-field warnings.
- Separate source-explicit details, chef-entered corrections, agent inferences, and unknown fields.
- Require chef review before promoting an extracted social recipe into the trusted personal library.
- Review imports in batches (default 10, adjustable up to 50). The chef can exclude individual recipes before approving a batch.
- Support duplicate review rather than silently creating or overwriting an existing recipe.
- In discovery results, distinguish saved-library recipes, unreviewed inbox candidates, web results, and AI-created recipes.
