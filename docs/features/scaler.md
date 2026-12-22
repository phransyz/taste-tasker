# Scaler — Feature Specification (drop-in module)

## Summary

Multiply a recipe's ingredient quantities by a factor — ½×, 1½×, 2×, 3×, or custom — without rewriting the recipe. Specified as a **drop-in module**: pure scaling functions plus a small factor-picker control, designed to embed inside Cook Mode or any recipe view so scaled amounts appear wherever ingredients are shown.

## User story

The recipe serves 2; I'm cooking for 5. Or it makes a vat and I want half. I want every amount adjusted, the original still visible for reference, and anything that can't be scaled honestly flagged instead of fudged.

## Design contract

Scaler owns exactly two things:

1. **Pure functions** that transform one raw ingredient line at a time (no UI, no state, easily unit-tested).
2. **A factor-picker control** (preset buttons + custom input) that emits the current factor.

The host (Cook Mode, recipe detail, shopping list) owns rendering. Scaler never mutates stored recipe data — scaling is a display-time transform over raw lines, so factor 1 always reproduces the original exactly.

```ts
interface ScaledLine {
  original: string;        // raw line, untouched
  scaled: string;          // line with quantity replaced (=== original if unscaled)
  wasScaled: boolean;      // false → host should flag the line
  quantity?: number;       // parsed original quantity, if any
  scaledQuantity?: number; // quantity × factor, pre-formatting
}

function scaleIngredientLine(line: string, factor: number): ScaledLine;
function scaleRecipe(recipe: Recipe, factor: number): { groups: { heading?: string; lines: ScaledLine[] }[] };
```

Data model (host's responsibility):

```ts
interface IngredientGroup { heading?: string; items: string[] }  // raw lines
interface Recipe {
  id: string; title: string; creator?: string;
  ingredientGroups: IngredientGroup[]; steps: string[]; sourceUrl?: string;
}
```

## Core behavior

### Factor picker
- Presets: **½×, 1×, 1½×, 2×, 3×**, plus a **custom** numeric input (accepts decimals and fractions like `2.5` or `5/2`).
- 1× is the neutral state: original lines, no flags, no visual noise.
- Changing factor re-renders instantly; no apply button.

### Quantity parsing (per line)
Parse the leading quantity of a raw ingredient line in all common forms:
- Integers and decimals: `2 eggs`, `1.5 cups flour`
- Fractions: `1/2 tsp salt`, unicode `½ tsp salt`, `¾ cup sugar`, `⅓ cup oil`
- Mixed numbers: `1 1/2 cups milk`, `1½ cups milk`
- Ranges: `2–3 cloves garlic`, `2 to 3 tbsp oil` → scale **both** ends
- Attached units: `200g flour`, `500ml stock`
- Parenthetical equivalents: `1 cup (240 ml) milk` → scale the parenthetical too, or drop it when scaled — never leave a stale equivalent. (Scaling both is preferred.)

### What never scales
- **Temperatures** (`350°F`), **times** (`20 minutes`), **pan sizes** (`9-inch pan`) — these appear in steps, but if a line contains them, leave them alone.
- **Vague amounts:** `a pinch of salt`, `salt to taste`, `a handful of herbs`, `olive oil, for frying` → `wasScaled: false`, line shown unchanged and flagged.
- **Amount-less lines** generally: unchanged + flagged. The flag is a feature — it tells the cook "season this yourself at the new size."

### Formatting scaled quantities
- Prefer **kitchen fractions** when the result is within ~0.03 of one: ¼, ⅓, ½, ⅔, ¾ (and mixed numbers: `1½`). E.g. `1/3 cup × 2` → `⅔ cup`; `3/4 cup × 2` → `1½ cups`.
- Otherwise round to a sensible increment: 2 decimal places max, trailing zeros trimmed (`0.4`, not `0.40`).
- Large counts round to whole or half units where the unit is countable (`2 eggs × 1.5` → `3 eggs`; `1 egg × 1.5` → `1½ eggs` — let the cook decide how to halve an egg, don't round it away).
- Pluralize the unit when crossing 1 (`1 cup` → `2 cups`; `2 cups` at ½× → `1 cup`). Best-effort on common units (cup, tbsp, tsp, clove, can); never mangle the ingredient name.

### Display (host guidance)
- Show **original beside scaled** (`1 cup → 2 cups flour`) or scaled with original muted — the cook must always be able to see what the recipe actually said.
- Flag unscaled lines visibly but quietly (e.g. a small "not scaled" marker), only when factor ≠ 1.

## Integration points

- **Cook Mode:** embed the factor picker in the ingredients panel; scaled lines render there. Optionally scale quantities mentioned in step text — best-effort only, and only amounts that clearly refer to ingredients; when in doubt, leave step text untouched.
- **Converter:** compose as scale-then-convert (apply factor to the parsed quantity, then convert units) so rounding happens once, at the end.
- **Shopping list:** scale before aggregating across recipes.

## Edge cases

- Factor ≤ 0 or non-numeric custom input: reject, keep previous factor.
- Very small results (`1 tsp × ¼` → `¼ tsp`): kitchen fractions handle this; below ⅛ tsp, show decimal rather than 0.
- Lines starting with a word-number (`one onion`): parsing word-numbers is optional; if unsupported, flag as unscaled rather than guessing.
- Multiple quantities in one line (`2 tbsp plus 1 tsp sugar`): scale the first; scaling subsequent ones is a bonus, leaving them stale is a bug — either scale all or flag the line.

## Acceptance criteria

1. Presets and custom factors re-render all lines instantly; 1× reproduces originals exactly with no flags.
2. Fractions, mixed numbers, unicode fractions, decimals, ranges, and attached units all scale correctly.
3. Amount-less and vague lines are unchanged and flagged at any factor ≠ 1.
4. Temperatures/times/pan sizes never scale.
5. Original amounts remain visible alongside scaled ones.
6. `scaleIngredientLine` is pure: same input → same output, no side effects.

### Reference test (from the original app)

Spicy Garlic Scallion Udon at 2×: **8 of 9 lines scaled**, originals shown beside scaled amounts, the one amount-less line flagged.
