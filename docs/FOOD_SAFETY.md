# FOOD_SAFETY — Safety Policy and Agent Requirements

## 1. Purpose and limits

Food safety is a mandatory planning constraint. This document defines application behavior; it is not a substitute for current official guidance, professional judgment, medical advice, or local requirements. The application must not guarantee that food is allergen-free or safe for a particular person's medical condition.

## 2. Source hierarchy

Use current authoritative sources appropriate to the food and process, prioritizing:

1. USDA Food Safety and Inspection Service (FSIS) for meat, poultry, safe handling, cooking, cooling/storage guidance within its remit.
2. U.S. Food and Drug Administration (FDA) for food safety guidance within its remit.
3. State and local health authorities for applicable local guidance.
4. Other recognized public health authorities when relevant.
5. Recipe authors and commercial sources only as supplementary cooking context, never as authority to override safety guidance.

Store source title, URL, issuing organization, access/review date, relevant recommendation, and the food/process to which it applies. Revalidate source currency before relying on time-sensitive limits.

## 3. Mandatory review scope

Review every task involving:

- Advance preparation of perishable ingredients or assembled dishes.
- Refrigerated, frozen, or room-temperature storage.
- Cooling and storage of cooked foods.
- Thawing.
- Marinating and raw animal products.
- Cooking temperatures and measurement methods.
- Reheating.
- Hot/cold holding and serving duration.
- Transport, if included in a meal plan.
- Allergen substitutions and cross-contact concerns.

## 4. Review outcomes

- `approved`: sufficient authoritative support and required conditions represented.
- `conditional`: allowed only if explicit conditions are satisfied and tracked.
- `rejected`: proposed method conflicts with applicable safety guidance.
- `needs_review`: insufficient or conflicting information; do not present as approved.

A missing review is not an approval. A rejected or needs-review task must be blocked from an approved execution plan unless it is changed and reviewed again.

## 5. Required review record

For each safety-sensitive task capture:

- Food and process description.
- Ingredient/recipe/task version.
- Relevant hazards and risk factors.
- Required temperature/time/storage conditions where applicable.
- Measurement method or evidence needed.
- Cooling/reheating/holding requirements as applicable.
- Conditions and prerequisites.
- Authoritative citations and access date.
- Reviewer/agent run and review timestamp.
- Status and rationale.

Do not infer a missing safe storage duration, cooling method, or temperature from a recipe's silence. Return `needs_review` and ask for authoritative verification or chef input.

## 6. Advance preparation

For each proposed make-ahead step, determine whether the specific food and process can be prepared in advance and under what conditions. Distinguish preparation of components from storage of an assembled dish. Include safe packaging, separation of raw and ready-to-eat foods, refrigeration/freezing requirements, labeling, and time limits where authoritative guidance provides them.

The system must not create generic “prep three days ahead” rules. Earliest preparation time must be derived from the exact food, process, recipe instructions, and current authoritative guidance. If no reliable limit is available, do not approve the proposed window.

## 7. Cooling, reheating, and holding

Represent cooling, reheating, and holding as explicit tasks with measurable conditions and dependencies. Avoid vague instructions such as “cool quickly” or “reheat thoroughly” when an authoritative numeric standard applies. The application should present the applicable source and require the chef to record required checks where appropriate.

## 8. Allergens and restrictions

- Treat declared allergies as strict constraints unless the user explicitly clarifies otherwise; do not suggest a substitution as safe without assessing ingredients, labels, and cross-contact limitations.
- Ingredient substitutions can introduce hidden allergens or change handling requirements.
- The app cannot verify manufacturing cross-contact from a recipe page.
- Show uncertainty and prompt the chef to verify product labels and kitchen cross-contact controls.
- Never describe a recipe as “allergen-free” based only on AI analysis.

### 8.1 Chef dietary restriction exception

The chef may let a specific dish break a meal's dietary restriction. Example: the meal is dairy-free, and the chef keeps dairy in one dish.

- Only the chef can grant it. No agent may grant, assume, or apply one on its own.
- It applies to one dish (menu item and recipe version) and one restriction. The restriction stays active for every other dish. A changed recipe or restriction makes the exception stale.
- The dish is labelled as containing the restricted ingredient everywhere it appears. It is never shown as compliant.
- For an allergy, the chef must first acknowledge that the dish may harm the affected guest. Cross-contact risk to other dishes is still reviewed and shown.
- Record the reason (optional), time, and versions. Duplicating a meal does not copy the exception.
- It does not waive food-handling requirements: temperatures, times, cooling, storage, reheating, and holding.

## 9. Scheduling enforcement

- Safety constraints are hard constraints in schedule generation and replanning.
- Schedule optimizer cannot shorten required cooling, resting, cooking, reheating, or holding conditions.
- Any change to a safety-relevant start/end time, storage window, or sequence triggers re-review.
- If a schedule becomes unsafe, mark it blocked and propose safe alternatives or a later serving time.
- No user or agent override can convert a rejected review into an approved review. The task must be changed and reviewed anew. The chef's dietary restriction exception (§8.1) is a separate decision and never changes a food-handling review.

## 10. UI presentation

Display safety status close to the task, not only in a separate report. Show blocking warnings prominently and explain what is unknown, what source applies, and what action is required. Never use color alone to communicate status.

## 11. Verification and maintenance

Safety rules and source references require periodic review. Tests should cover missing sources, stale reviews, changed task versions, conflicting sources, unsafe timeline edits, and restriction changes. Safety guidance content should be versioned and updated deliberately rather than silently overwritten.
