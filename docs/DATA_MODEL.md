# DATA_MODEL — Feast Planner

## Modeling principles

- A Meal is the aggregate root for a single planned occasion.
- Original recipes, recipe versions, and meal-specific menu selections are distinct.
- All derived plans record the source versions from which they were generated.
- Quantities use explicit units and normalized ingredient identities; never discard original source units.
- Chef approvals and schedule revisions are auditable.
- Historical meals are preserved; duplication creates a new aggregate.

## Core entities

### User / Auth

Single local user account for initial product. `User` includes id, password_hash, created_at, updated_at. `Session` includes id, user_id, token_hash, expires_at, created_at, last_seen_at, revoked_at. Keep architecture compatible with future multi-user extension without implementing roles now.

`LoginAttempt` (`login_attempt`) includes id, ip, attempted_at. It records failed logins only, for per-IP rate limiting.

### Meal

`Meal`: id, name, occasion, description, target_date, serving_at, timezone, guest_count, status, dessert_preference (`undecided | wanted | not_wanted`), notes, created_at, updated_at, completed_at, version.

`MealAvailability`: id, meal_id, starts_at, ends_at, source (`manual | calendar`), calendar_event_ref nullable, label nullable, availability_type (`unavailable | available`), created_at. Avoid storing unnecessary event details.

`MealEquipment`: id, meal_id, equipment_id, quantity_available, notes.

`MealRestriction`: id, meal_id, restriction_type (`allergy | strict_exclusion | dietary_pattern | preference | process | equipment`), subject, strictness, cross_contact_concern, substitution_allowed, notes, active, version.

`RestrictionException`: id, meal_id, restriction_id, restriction_version, menu_item_id, recipe_version_id, reason nullable, allergy_acknowledged_at nullable, granted_at, revoked_at nullable. Chef-only.

### Recipe provenance and versions

`Recipe`: id, title, recipe_type (`published | adapted | ai_created | manual`), canonical_source_url nullable, source_title, author, publisher, created_at, updated_at, archived_at.

`RecipeSource`: id, recipe_id, external_id nullable, url, title, author, publisher, platform, creator_account, retrieved_at, source_type (`website | social_media | book | chef_provided | ai_generated | other`), rights_notes, source_metadata_json. Source content must be handled according to platform/site terms and copyright policy.

`RecipeInboxItem`: id, external_id nullable, submitted_url nullable, source_type, platform nullable, creator_account nullable, submitted_text nullable, uploaded_asset_ref nullable, extraction_status (`queued | extracting | needs_chef_review | ready | failed | dismissed`), extracted_recipe_json nullable, missing_fields_json, confidence_notes, linked_recipe_id nullable, imported_at, reviewed_at. Uploaded assets should use the application's approved file-storage mechanism; do not store arbitrary large media blobs in recipe rows.

`RecipeVersion`: id, recipe_id, version_number, parent_version_id nullable, yield_quantity, yield_unit, prep_duration_minutes nullable, cook_duration_minutes nullable, instructions_json, equipment_json, notes, created_by (`chef | agent | import`), status (`draft | pending_review | approved | superseded`), created_at, approved_at, change_summary.

`RecipeIngredient`: id, recipe_version_id, ingredient_id nullable, group_heading nullable, display_name, quantity_decimal nullable, unit_id nullable, preparation_state, ingredient_form, optionality, notes, source_text, sort_order.

`RecipeReview`: id, recipe_version_id, review_type, result, findings_json, restriction_version_snapshot, reviewed_at, agent_run_id nullable.

### Ingredient catalog and units

`Ingredient`: id, canonical_name, category, default_form, notes, created_at, updated_at.

`IngredientAlias`: id, ingredient_id, alias, locale, source.

`Unit`: id, code, display_name, dimension (`mass | volume | count | length | temperature | other`), canonical_factor nullable, base_unit nullable.

`IngredientConversion`: id, ingredient_id, from_unit_id, to_unit_id, factor, conversion_kind (`exact | estimated | purchasing`), expected_min_factor nullable, expected_max_factor nullable, source, confidence, approved_by_chef, is_default, notes. Ingredient-specific volume-to-mass and count-to-count/weight conversions require a defensible ingredient-specific basis; estimated conversions must never be represented as exact.

`IngredientPurchaseUnitPreference`: id, ingredient_id, preferred_purchase_unit_id, rounding_increment, notes, updated_at. This expresses how the chef prefers to buy an ingredient (for example, bulbs rather than cloves) without changing recipe units.

### Menu

`MenuItem`: id, meal_id, recipe_id, selected_recipe_version_id, display_name, course, notes, status (`candidate | researching | adaptation | pending_approval | approved | rejected`), sort_order, version.

`MenuItemCategory`: id, menu_item_id, category (`protein | starch | vegetable | appetizer | salad | sauce | bread | dessert | beverage | other`), classification_basis, chef_confirmed.

`MenuApproval`: id, meal_id, approval_type (`item | overall_menu`), target_id, target_version, decision (`approved | rejected | needs_changes`), notes, decided_at.

### Safety

`SafetyReview`: id, meal_id, target_type, target_id, target_version, status (`approved | conditional | rejected | needs_review`), hazards_json, conditions_json, rationale, sources_json, reviewed_at, agent_run_id, superseded_at.

`SafetyRequirement`: id, safety_review_id, requirement_type, description, threshold_or_limit, unit, applies_at, satisfied_at nullable, evidence_notes.

### Preparation and cooking

`PrepTask`: id, meal_id, title, instructions, task_group, planned_start, planned_end, actual_start, actual_end, status, storage_instructions, required_by, safety_review_id nullable, source_plan_version, notes.

`PrepTaskIngredient`: id, prep_task_id, ingredient_id, quantity, unit_id, preparation_state, recipe_ingredient_id nullable.

`CookingTask`: id, meal_id, menu_item_id nullable, title, instructions, task_type (`active | unattended | wait | rest | cool | reheat | hold | serve | other`), planned_start, planned_end, actual_start, actual_end, status, equipment_id nullable, safety_review_id nullable, source_plan_version, notes.

`TaskDependency`: id, predecessor_task_type, predecessor_task_id, successor_task_type, successor_task_id, dependency_type (`finish_to_start | start_to_start | finish_to_finish`), lag_minutes.

`Equipment`: id, name, equipment_type, capacity, notes.

### Grocery and inventory

`GroceryRequirement`: id, meal_id, ingredient_id nullable, display_name, required_quantity, unit_id, ingredient_form, preparation_state, status, source_plan_version, notes.

`GroceryRequirementSource`: id, grocery_requirement_id, recipe_version_id, recipe_ingredient_id, contributing_quantity, contributing_unit_id.

`InventoryEntry`: id, ingredient_id nullable, display_name, quantity, unit_id, location, checked_at, notes.

`MealOwnedIngredient`: id, meal_id, grocery_requirement_id, quantity, unit_id, source_inventory_entry_id nullable, recorded_at.

`PurchaseEntry`: id, meal_id, grocery_requirement_id, quantity, unit_id, store, purchased_at, notes.

`GroceryPurchaseRecommendation`: id, grocery_requirement_id, required_quantity, required_unit_id, normalized_quantity nullable, normalized_unit_id nullable, conversion_id nullable, conversion_snapshot_json nullable, recommended_purchase_quantity nullable, recommended_purchase_unit_id nullable, estimated_surplus_quantity nullable, status (`recommended | chef_adjusted | needs_review | unavailable`), created_at. Store the conversion snapshot so a later reference-data change does not rewrite a previously reviewed recommendation.

### Agents, audit, and history

`AgentRun`: id, meal_id nullable, agent_type, status, provider, model, input_version_refs_json, started_at, completed_at, error_code, error_summary, idempotency_key.

`AgentProposal`: id, agent_run_id, proposal_type, target_type, target_id, target_version, proposal_json, rationale, status (`pending | accepted | rejected | superseded`), created_at, decided_at.

`AuditEvent`: id, meal_id nullable, actor_type (`chef | agent | system`), actor_id nullable, action, target_type, target_id, before_json, after_json, created_at, correlation_id.

`ScheduleRevision`: id, meal_id, revision_number, based_on_revision_id nullable, reason, proposed_by, status (`draft | pending_approval | approved | rejected | superseded`), target_serving_at, created_at, approved_at, snapshot_json.

## Relationships

- Meal 1:N MenuItem, MealRestriction, MealAvailability, PrepTask, CookingTask, GroceryRequirement, AgentRun, AuditEvent, ScheduleRevision.
- Recipe 1:N RecipeVersion and RecipeSource.
- RecipeVersion 1:N RecipeIngredient and RecipeReview.
- MenuItem references one selected RecipeVersion; historical versions remain addressable.
- GroceryRequirement 1:N GroceryRequirementSource, MealOwnedIngredient, PurchaseEntry.
- PrepTask and CookingTask can reference a SafetyReview for the exact task version.
- TaskDependency connects tasks in the same meal schedule.

## Invariants and transaction rules

1. Meal cannot be marked menu-approved unless required categories are covered and required item approvals are current.
2. A restriction version change invalidates compatibility reviews for affected recipe versions.
3. A menu item cannot be approved against a superseded or incompatible recipe version. An incompatible version may be approved only with a current `RestrictionException` for each restriction it breaks.
4. Grocery requirements are generated only from approved recipe versions and current guest/yield scaling.
5. Owned and purchased quantities remain separate; updates never erase historical purchase records.
6. Unit conversion must be dimensionally valid. Ingredient-specific conversions require an approved conversion record or explicit chef entry.
7. A task with safety status rejected or needs_review cannot be represented as safety-approved.
8. Schedule approval validates dependencies, resource constraints, availability, and safety.
9. Duplicate meal copies selected content into a new meal and resets execution-specific state and approvals.
10. Agent proposals apply only if their target version still matches; otherwise they become stale and must be regenerated.

## Versioning and derived data

Every generated grocery/prep/cooking plan stores the meal version, selected recipe version IDs, restriction versions, and generator version. When source inputs change, mark affected artifacts stale. Recompute selectively and retain the previous approved snapshot for audit and rollback.

## Recipe intake and grocery conversion invariants

- `external_id` is the source system's stable identifier (for the Muse catalog, the record `id`). Imports match on it together with the source platform, so a weekly update is linked to the existing inbox item or recipe instead of creating a duplicate, and still requires chef review before changing the library.
- A social-media post is a source/provenance record, not automatically a complete or verified recipe.
- Recipe inbox extraction must retain field-level provenance where practical: source-explicit, chef-entered, agent-inferred, or missing.
- An inbox item must be reviewed before it is promoted into the trusted personal recipe library.
- Do not assume that a social platform offers an API, permits automated extraction, or grants rights to retain/repost media. Use user-provided content and permitted integrations only.
- Bulk imports must validate rows, report errors, detect likely duplicates, and never silently overwrite existing recipes.
- Exact unit conversions and estimated ingredient-specific conversions are separate kinds. Only exact conversions may be presented without approximation language.
- Purchase rounding is applied after compatible quantities are aggregated and converted to the selected purchase unit.
- Estimated surplus is explicitly labeled as approximate. Preserve the original recipe-unit requirements for traceability.
- A chef-confirmed conversion preference may be used for future estimates but must remain editable and attributable.
