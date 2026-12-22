# Converter — Feature Specification (drop-in module)

## Summary

Toggle a recipe between **US**, **Metric**, and **As written** units. Only foreign units change: in US mode, grams become ounces while cups stay cups; in Metric mode, the reverse. Specified as a **drop-in module** — pure conversion functions plus a three-way toggle — designed to embed inside Cook Mode or any recipe view.

## User story

Half my saved recipes are European (grams, milliliters, Celsius) and my kitchen is American, or vice versa. I want amounts in the units my tools measure, without the recipe being rewritten and without fake precision.

## Design contract

Converter owns exactly two things:

1. **Pure functions** that transform one raw line at a time (ingredients or steps).
2. **A three-way toggle control** (`US | Metric | As written`) that emits the current mode.

The host owns rendering. Conversion is a display-time transform over raw text; stored data is never modified, and **As written** always reproduces the original exactly.

```ts
type UnitMode = 'us' | 'metric' | 'original';

interface ConvertedLine {
  original: string;
  converted: string;       // === original when nothing needed converting
  changed: boolean;
}

function convertLine(line: string, mode: UnitMode): ConvertedLine;
```

Data model (host's responsibility):

```ts
interface IngredientGroup { heading?: string; items: string[] }  // raw lines
interface Recipe {
  id: string; title: string; creator?: string;
  ingredientGroups: IngredientGroup[]; steps: string[]; sourceUrl?: string;
}
```

## Core rules

1. **Only foreign units change.** In US mode, metric amounts convert and US amounts pass through untouched. In Metric mode, the opposite. A mixed recipe converges to one system; a native recipe is unchanged.
2. **Never convert volume ↔ weight.** Cups do not become grams; grams do not become cups. Without per-ingredient density, that conversion is a guess, and a wrong guess ruins food. Volume converts within volume, weight within weight, temperature within temperature, length within length.
3. **Kitchen rounding, not calculator precision.** Converted values round to amounts a cook can measure (see table). `200 g → 7 oz`, not `7.0548 oz`.
4. **Already-dual amounts stay.** `350°F (180°C)` needs no conversion in either mode — leave it exactly as written.

## Conversion table

| Quantity | US → Metric | Metric → US | Rounding |
|---|---|---|---|
| Temperature | °F → °C | °C → °F | Nearest 5° (180°C → 355°F; 350°F → 175°C) |
| Weight | oz → g (×28.35), lb → kg (×0.4536) | g → oz (÷28.35), kg → lb | Whole grams under 100 g, nearest 5 g above; whole or ½ oz; lb to ¼ |
| Volume | cup → ml (×240), tbsp → ml (×15), tsp → ml (×5), fl oz → ml (×30) | ml → tbsp/cup, l → qt/cup | ml to nearest 5; tbsp/cup in kitchen fractions (¼, ⅓, ½, ⅔, ¾) |
| Length | inch → cm (×2.54) | cm → inch | Nearest ½ cm / ½ inch (pan sizes) |

Volume presentation guidance (metric → US): under 60 ml prefer tbsp (`100 ml → 6¾ tbsp`); 60–240 ml offer cups with fractions (`240 ml → 1 cup`); above that, cups decimal or quarts. Pick one primary unit per amount — never show `6¾ tbsp (100 ml)`-style duals unless the original had them.

Unit spellings to recognize: `g, gram(s), kg, oz, ounce(s), lb(s), pound(s), ml, l, liter(s)/litre(s), cup(s), tbsp, tablespoon(s), tsp, teaspoon(s), fl oz, °C, °F, C, F` (temperature only with degree context), `cm, inch, in, "` (length only in pan-size context). Attached forms included: `200g`, `180°C`, `9-inch`.

## Behavior details

- **Ingredient lines and step text both convert.** Temperatures live in steps ("bake at 180°C"); amounts live in ingredients. The toggle applies to the whole recipe view.
- **Ranges convert both ends** (`180–200°C`, `2–3 tbsp`).
- **Fractions and mixed numbers parse** the same way as in the Scaler spec (`½ cup`, `1 1/2 cups`, `1.5 l`).
- **Counts don't convert:** `2 eggs`, `3 cloves` pass through in every mode.
- **Vague amounts** (`a pinch`, `to taste`) pass through unchanged.
- The toggle's state is per-view or global — host's choice; global with persistence is friendlier. Default: **As written**.

## Integration points

- **Cook Mode:** embed the toggle with the ingredients panel; converted amounts show there and temperatures convert in step text.
- **Scaler:** compose as scale-then-convert — apply the factor to the parsed quantity first, convert units second, round once at the end. (Convert-then-scale double-rounds.)
- Both modules together give the full matrix: any recipe, any size, either unit system, original always one toggle away.

## Edge cases

- **Ambiguous `C`:** `1 C flour` is a cup; `180 C` is Celsius. Disambiguate by magnitude and context (number ≥ 100 or oven/bake/preheat nearby → temperature; small number before an ingredient → cup). When truly ambiguous, leave unchanged.
- **`gas mark`:** optional support (gas mark 4 ≈ 350°F / 180°C). If unsupported, pass through.
- **Already-converted parentheticals** (`1 cup (240 ml)`): in Metric mode this becomes `240 ml` (drop the redundant original) or stays dual — pick one behavior and be consistent; never produce `240 ml (240 ml)`.
- **Precision theater:** if a conversion would need more than 2 significant decimals to be "exact," the kitchen rounding above is the correct answer, not a compromise.

## Acceptance criteria

1. US mode converts metric amounts/temperatures and leaves US ones byte-identical; Metric mode mirrors it; As written is always byte-identical to the source.
2. No volume↔weight conversion ever occurs.
3. Converted values use kitchen rounding (nearest 5° temps, whole oz, fractional tbsp/cups).
4. Ranges, fractions, attached units, and step-text temperatures convert; counts and vague amounts don't.
5. Dual-unit amounts are left as written.
6. `convertLine` is pure: same input → same output, no side effects.

### Reference tests (from the original app)

Lemon Plum Cake → US mode: `180°C → 355°F`, `200 g → 7 oz`, `100 ml → 6¾ tbsp`.

Corpus check on the original 283-recipe book (lines containing each unit): 29 °C, 44 grams, 13 ml, 78 cups, 85 tbsp — a useful smoke test that the parser recognizes real-world spellings at scale.
