# Cook Mode — Feature Specification

## Summary

A focused, hands-busy cooking view for a single recipe: one step at a time in large type, Back/Next navigation, the ingredient list tucked within reach, and countdown timers that appear automatically on steps that state a time. Designed to be usable at arm's length with messy hands.

## User story

I'm mid-recipe. I don't want to scroll a long page, lose my place, or set a separate kitchen timer. I want the current step big and obvious, one tap to move on, and a timer right there when the step says "bake 20 minutes."

## Data requirements

```ts
interface IngredientGroup {
  heading?: string;        // e.g. "For the sauce"
  items: string[];         // raw lines, e.g. "200 g sugar", "salt to taste"
}

interface Recipe {
  id: string;
  title: string;
  creator?: string;
  ingredientGroups: IngredientGroup[];
  steps: string[];         // ordered, full text
  sourceUrl?: string;
}
```

Cook Mode needs `title`, `ingredientGroups`, and `steps`. Ingredient lines and steps are raw text; Cook Mode parses only durations out of step text (see Timers). It never modifies the recipe.

## Core behavior

### Entry points
- A **"Cook mode"** button on every recipe card/detail view that has at least one step.
- Opening Cook Mode starts at step 1. (Optionally remember the last step per recipe and offer "Resume at step N" — nice-to-have, not required.)

### Layout
- **Header:** recipe title, "Step X of Y", and a progress bar.
- **Ingredients panel:** collapsed by default, tucked above the step area; one tap expands it to show the full grouped ingredient list (group headings preserved). It overlays or pushes content — it must not lose the cook's place in the steps.
- **Step area:** the current step's full text in large, high-contrast type. Never truncated, never summarized.
- **Navigation:** large Back / Next touch targets at the bottom. Back is disabled on step 1. On the last step, Next becomes **"Done"** and leads to a simple completion state (with a way back to the recipe and a "Start over" option).

### Navigation inputs
- Tap/click Back and Next.
- **Arrow keys:** ← / → move between steps (desktop).
- Optional: swipe left/right on touch devices. If implemented, it must not conflict with scrolling a long step.

### Timers
- Parse durations from the current step's text. A timer button appears **only where the step states a time** — steps without a stated time show no timer UI.
- Patterns to detect:
  - `20 minutes`, `20 min`, `20 mins`
  - `1 hour`, `1 hr`, `1.5 hours`, `1½ hours`, `1 hour 30 minutes`
  - `45 seconds`, `30 sec`
  - Ranges: `10–15 minutes`, `10 to 15 minutes` → offer a timer; alert at the low end, label it with the full range (e.g. "10–15 min").
- A step may contain **multiple durations** ("sear 2 minutes per side, then rest 10 minutes") → one timer button per duration, labeled with its length.
- Tapping a timer button starts a countdown shown in place: remaining time, pause/resume, cancel/reset.
- **Timers keep running while navigating between steps.** A running timer is visible (e.g. a persistent chip in the header) no matter which step is on screen.
- At zero: audible alert (Web Audio beep) plus a visual flash; the timer stays in an "expired" state until dismissed. Respect that audio may require a prior user gesture — starting the timer is that gesture.
- Do not parse temperatures, quantities, or pan sizes as durations. "350°F for 20 minutes" yields one 20-minute timer.

### Screen wake lock
- Request a screen wake lock (`navigator.wakeLock`) while Cook Mode is open so the display doesn't sleep mid-step; release it on exit. Degrade silently where unsupported.

## Integration points

- **Scaler / Converter modules:** if present, the ingredients panel shows scaled/converted amounts, and their controls are reachable from Cook Mode without leaving it. Cook Mode itself owns no scaling/conversion logic — it renders whatever lines the modules produce.
- **Cook Together:** shares this spec's duration parser to estimate recipe lengths.

## Edge cases

- **Recipe with no steps** (reference-only entry): don't offer Cook Mode, or open to the ingredients panel with a note that no steps are recorded. Never show an empty step screen.
- **Very long step:** step area scrolls; navigation stays pinned and reachable.
- **Step with a duration in a subordinate clause** ("meanwhile, chill for at least 1 hour"): still offer the timer; the cook decides.
- **"Overnight" / "until doubled":** no numeric duration → no timer. Don't invent one.
- **Exiting mid-timer:** warn only if a timer is running; otherwise exit freely. State (current step) may be discarded.

## Acceptance criteria

1. Opening Cook Mode on a recipe shows step 1, "Step 1 of Y", progress bar, Back disabled.
2. Next/Back and ←/→ move through all steps; last step's Next reads "Done" and reaches a completion state.
3. Ingredients panel expands to show grouped ingredients with headings, and collapses without changing the current step.
4. A step reading "…cook 2 minutes…" shows a 2-minute timer button; starting it counts down, survives navigating to other steps, and alerts at zero.
5. A step with no stated time shows no timer button.
6. A step with two stated times shows two independently controllable timers.
7. Temperatures and quantities in step text never produce timers.

### Reference test (from the original app)

Red Wine Beef Short Ribs: Cook Mode opens on step 1, Next advances through steps, and step 3 offers a 2-minute timer whose countdown runs correctly.
