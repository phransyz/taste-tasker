# Use It Up — Feature Specification

## Summary

Ingredient-first recipe search. Type what's in the fridge — "cabbage", "ground pork, scallion" — and get back the recipes that use **all** of it, ranked so the ones needing the fewest additional ingredients come first. Built for using up what's on hand, not for browsing.

## User story

I have half a cabbage and some ground pork going spare. Which of my saved recipes actually use these, and which one asks the least of my pantry beyond that?

## Data requirements

```ts
interface IngredientGroup {
  heading?: string;
  items: string[];         // raw lines, e.g. "1 small cabbage, shredded", "salt to taste"
}

interface Recipe {
  id: string;
  title: string;
  creator?: string;
  ingredientGroups: IngredientGroup[];
  steps: string[];
  sourceUrl?: string;
}
```

Use It Up needs `title` and `ingredientGroups`. Only recipes with at least one ingredient line are searchable; the UI should say how many recipes were searched (e.g. "Searching 282 recipes with ingredient lists") so a thin result set is explainable.

## Core behavior

### Input
- A single text field accepting **comma-separated ingredients**: `ground pork, scallion`.
- Search runs live as the user types (debounced) or on submit — either is fine; live feels better.
- Terms are trimmed and lowercased; empty terms are ignored.

### Matching
- **AND semantics:** a recipe matches only if *every* term matches at least one of its ingredient lines. Different terms may match the same line or different lines.
- Matching is against the **raw ingredient line text**, normalized:
  - Case-insensitive.
  - Substring match on word boundaries where possible, so `pork` matches "ground pork" but not "pork" hidden inside another word.
  - Simple plural tolerance: `scallion` matches "scallions" and vice versa (strip a trailing "s" from term and candidate words, or match term + optional "s").
  - Quantities and units in lines are irrelevant to matching — "2 cups shredded cabbage" matches `cabbage`; amount-less lines ("cabbage, to serve") match too.
- Optional extension: a small synonym table (`scallion` ↔ `green onion`, `cilantro` ↔ `coriander leaf`, `aubergine` ↔ `eggplant`). Ship without it if scope is tight; design the matcher so it can be added.

### Ranking
- **Shortest ingredient list first:** total ingredient-line count ascending. A 6-ingredient recipe that uses your cabbage beats a 19-ingredient one — less extra shopping, more likely to actually get cooked.
- Tie-breakers, in order: fewer *unmatched* ingredient lines; then title A–Z for stability.
- Do not rank by popularity, recency, or favorites — the ranking principle is the feature.

### Results display
- Each result: recipe title, creator if known, total ingredient count, and a "you have X of Y" style indicator where X = lines matched by the search terms.
- **Highlight matched ingredient lines** (or show them) so the cook can verify the match at a glance — substring matching will occasionally surprise, and transparency fixes that.
- Result count up top: "14 recipes use cabbage."
- Tapping a result opens the recipe (and from there, Cook Mode).

### Empty and no-result states
- Empty input: show a prompt with example searches, not the whole library.
- No matches: say so plainly, and if multiple terms were given, suggest dropping one ("No recipe uses all of these — try removing 'scallion'"). Optionally show near-misses (recipes matching all but one term) clearly labeled as such. Never silently fall back to OR semantics.

## Edge cases

- **Very common term** (`salt`, `oil`): matches nearly everything; ranking still applies. No special handling needed.
- **Term with a quantity** (`2 eggs`): strip leading numbers/units from terms before matching, or it will never match. `eggs` is the intent.
- **Duplicate terms** (`pork, pork`): dedupe.
- **Recipe with grouped ingredients:** flatten all groups for matching and counting; group headings are not ingredient lines and don't count toward the total.
- **Performance:** a few hundred recipes × ~10 lines each is trivially searchable client-side on every keystroke. No index needed at this scale; revisit only past ~10k recipes.

## Acceptance criteria

1. One term returns every recipe whose ingredient lines mention it, shortest list first.
2. Multiple comma-separated terms return only recipes matching all terms.
3. Plural/singular variants match each other; matching is case-insensitive.
4. Amount-less ingredient lines match; quantities in the query are ignored.
5. Matched lines are highlighted; result count and searched-recipe count are shown.
6. No-match state suggests dropping a term and never silently widens the search.

### Reference tests (from the original app, 282 searchable recipes)

- `cabbage` → **14 recipes**
- `ground pork, scallion` → **2 recipes**
- `leek` → **4 recipes**

(Counts are data-dependent; the semantics above are the spec.)
