# TODO — Feast Planner

Outline and order of work. **Status lives on GitHub**, not here: [issues](https://github.com/phransyz/taste-tasker/issues) and the [Feast Planner board](https://github.com/users/phransyz/projects/3).

## Working in parallel

- Issues in the same wave can run at the same time; start one once its blockers are closed.
- One branch and pull request per issue (`Closes #n`). Concurrent agents need separate worktrees; confirm before creating them.
- Schema changes go through one issue at a time to avoid migration conflicts.
- **Side** issues are independent and can start as soon as their blocker is closed, ahead of their phase.

## Phase 0: Bootstrap

| Wave | Issue | Blocked by |
|---|---|---|
| 0 | #1 Approve Phase 0 design | — |
| 0 | #2 Scaffold PNPM workspace and Next.js app | #1 |
| 0 | #27 Friendly dev URLs with portless | #2 |
| 1 | #3 Database package: PGlite and PostgreSQL | #2 |
| 1 | #4 Auth domain rules | #2 |
| 1 | #5 UI baseline: login and dashboard screens | #2 |
| 1 | #6 CI on both database engines | #2 |
| 2 | #7 Wire single-user authentication | #3, #4, #5 |
| 3 | #8 Playwright login tests | #7 |
| 3 | #9 Vercel and Neon preview deployment | #7 |

## Phase 1: Meals and recipes

| Wave | Issue | Blocked by |
|---|---|---|
| 1 | #10 Meal and recipe schema | #7 |
| 1 | #11 Muse export parser and validation | #2 |
| 1 | #34 Design pass: visual direction and tokens | #5 |
| 2 | #12 Meal create, edit, archive and workspace | #10, #34 |
| 2 | #13 Recipe library and manual entry | #10 |
| 2 | #14 Recipe inbox and batch approval | #10, #11 |
| 3 | #15 Duplicate a meal | #12, #13 |

## Phase 2: Research and menu

| Wave | Issue | Blocked by |
|---|---|---|
| side | #19 Choose a durable job mechanism for agents | #1 |
| epic | #20 Epic: recipe research and menu intelligence | #14, #19 |

## Phase 3: Groceries

| Wave | Issue | Blocked by |
|---|---|---|
| epic | #21 Epic: ingredients and groceries | #20 |

## Phase 4: Prep and safety

| Wave | Issue | Blocked by |
|---|---|---|
| epic | #22 Epic: prep planning and food safety | #20 |

## Phase 5: Cooking

| Wave | Issue | Blocked by |
|---|---|---|
| side | #16 Scaler pure functions | #2 |
| side | #17 Converter pure functions | #2 |
| side | #18 Step duration parser | #2 |
| epic | #23 Epic: cooking schedule, execution and kitchen tools | #22 |

## Phase 6: Calendar and hardening

| Wave | Issue | Blocked by |
|---|---|---|
| epic | #24 Epic: calendar and hardening | #23 |
