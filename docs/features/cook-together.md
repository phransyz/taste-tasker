# Cook Together — Feature Specification

## Summary

Cook several dishes so they all finish at the same time. Pick up to 3 recipes and a serve time; the feature estimates each recipe's total duration, back-schedules a start time for each, merges every step into one chronological check-off timeline, and flags oven-temperature conflicts when two dishes need the oven at different temperatures.

## User story

I'm making short ribs, a cake, and a soup for a 6 PM dinner. I don't want to do start-time arithmetic for three recipes or discover at 5:30 that two dishes need the oven at different temperatures. Give me one timeline that tells me what to do and when.

## Data requirements

```ts
interface IngredientGroup {
  heading?: string;
  items: string[];         // raw lines
}

interface Recipe {
  id: string;
  title: string;
  creator?: string;
  ingredientGroups: IngredientGroup[];
  steps: string[];         // ordered, full text — durations and oven temps are parsed from here
  sourceUrl?: string;
}
```

Cook Together needs `title` and `steps`. It depends on two parsers over step text: **duration parsing** (shared with Cook Mode) and **oven-temperature parsing** (specified below). It never modifies recipes.

## Core behavior

### Inputs
- **Recipe picker:** select 1–3 recipes (searchable list). Each selected recipe shows its estimated total duration so the cook can sanity-check before committing.
- **Serve time:** a clock time (e.g. 6:00 PM). Default to the next round hour at least 1 hour out.
- Changing recipes or serve time recomputes the whole plan immediately.

### Duration estimation
For each recipe, estimate total time as:

```
total = Σ (parsed step durations) + Σ (allowance for steps with no stated time)
```

- Parse durations from step text: `20 minutes`, `1½ hours`, `1 hour 30 minutes`, ranges `10–15 minutes` (use the **upper** end for planning), etc.
- Steps with no stated time get a flat **active-work allowance** (5 minutes is a good default; make it a named constant). Prep-heavy first steps ("chop the onions…") are the main source of error — the allowance is what keeps estimates honest.
- Always label totals as estimates ("≈ 4 h 5 min"). The plan is a guide, not a promise.

### Back-scheduling
- `start_i = serveTime − total_i` for each recipe.
- Each step gets a clock time: recipe start + cumulative durations/allowances of preceding steps.
- If a computed start time is in the past, still show the plan but mark that recipe "should have started at H:MM" — don't silently shift the serve time.

### Merged timeline
- All steps from all selected recipes in **one list, sorted by clock time**.
- Each row: clock time, recipe label (color-coded per recipe, consistent throughout), step text (full, untruncated; may wrap), and a checkbox.
- Checking off steps is the primary in-cooking interaction. Checked state persists for the session.
- A "now" marker shows where the current time falls in the list; overdue unchecked steps are visually flagged.
- Grouping by hour or by "up next" is optional; chronological order is not.

### Oven-conflict detection
- Parse oven temperatures from step text: `350°F`, `180°C`, `425 degrees`, `gas mark 4` (optional). Normalize to one scale for comparison (°F or °C).
- A recipe "needs the oven" from the step that states a temperature (or a preheat step) until its last oven step ends; approximate the window as [that step's clock time, recipe end]. Precision here is less important than catching real clashes.
- If two recipes' oven windows overlap and their temperatures differ by more than a tolerance (**25°F / ~15°C** — within that, dishes can usually share), show a **warning banner** naming the recipes and temperatures, e.g. "Oven conflict: Short Ribs need 140°C while Lemon Plum Cake needs 180°C and Roasted Leek Soup needs 425°F."
- The warning is advisory. Never block the plan or auto-reschedule; the cook may have two ovens or a workaround.

## Edge cases

- **One recipe selected:** degenerates gracefully to a single back-scheduled timeline (still useful).
- **Recipe with no parseable durations:** total = steps × allowance; label the estimate as rough.
- **Very long recipe** (overnight marinade stated as "8 hours"): the start time lands the previous day — show the date on start times that aren't today, and let the cook exclude passive time if they want (optional toggle: "ignore durations over 2 hours" for marinades/rises). At minimum, don't hide the problem.
- **Duplicate recipe selected twice:** prevent it in the picker.
- **Serve time exactly now:** plan shows all starts in the past with the "should have started" marking.

## Acceptance criteria

1. Selecting recipes and a serve time shows each recipe's start time and a merged chronological timeline.
2. Start times equal serve time minus estimated totals; step clock times are cumulative within each recipe.
3. Steps can be checked off; a now-marker and overdue flagging work against the real clock.
4. Two recipes needing the oven at clearly different temperatures with overlapping windows produce a warning naming both; compatible temperatures (within tolerance) produce none.
5. Changing the serve time shifts the entire plan; changing a recipe recomputes only what's needed but always consistently.
6. Past start times are flagged, never silently moved.

### Reference test (from the original app)

Recipes: Red Wine Beef Short Ribs, Lemon Plum Cake, Roasted Leek Soup. Serve time 6:00 PM.
Expected: short ribs start **1:58 PM**, Lemon Plum Cake **4:35 PM**, Roasted Leek Soup **4:51 PM**; oven warning lists **140°C / 180°C / 425°F**. (Exact times depend on the allowance constant; the ordering, spacing pattern, and warning are the invariant parts.)
