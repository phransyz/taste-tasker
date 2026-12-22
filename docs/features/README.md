# Recipe Feature Specs — Index

Five standalone feature specifications, exported from a working personal recipe book app. Each document is self-contained: drop any one of them into a project on its own and it has everything needed to build that feature, including the slice of the data model it depends on.

| File | Feature | One-liner |
|---|---|---|
| `cook-mode.md` | Cook Mode | One step at a time, large type, timers parsed from step text |
| `cook-together.md` | Cook Together | Up to 3 recipes back-scheduled from a serve time into one timeline |
| `use-it-up.md` | Use It Up | Ingredient-first search: "what can I make with what's in the fridge?" |
| `scaler.md` | Scaler | Multiply ingredient quantities by ½×–3× or a custom factor |
| `converter.md` | Converter | US ↔ Metric unit conversion for ingredient lines and temperatures |

## Design intent

- **Scaler and Converter are drop-in modules**, not screens. Each is specified as pure functions plus a small control, designed to be embedded inside Cook Mode (or any recipe view) so scaled/converted amounts show wherever ingredients appear.
- **Cook Together builds on Cook Mode's duration parsing.** If you build both, share the step-duration parser.
- **Use It Up is independent** of the other four; it only needs ingredient lists.

Suggested build order: Cook Mode → Scaler → Converter → Use It Up → Cook Together.

## Shared data model (repeated in each spec)

Recipes store ingredient lines and steps as **raw, full-fidelity text** — exactly as written in the source. All parsing (quantities, units, durations, temperatures) happens at display time in the feature modules. This keeps the stored data lossless and lets each feature improve its parser independently.

```ts
interface IngredientGroup {
  heading?: string;        // e.g. "For the sauce" — omit for a flat list
  items: string[];         // raw lines, e.g. "200 g sugar", "salt to taste"
}

interface Recipe {
  id: string;
  title: string;
  creator?: string;        // original author/source, for attribution
  ingredientGroups: IngredientGroup[];
  steps: string[];         // ordered, full text, never truncated
  sourceUrl?: string;      // link back to the original
}
```

## Not included

These specs cover the five cooking tools only. How recipes get *into* the book (in the original app: extraction from saved Instagram reels) is a separate system and is not specified here — bring your own recipe source that produces the `Recipe` shape above.
