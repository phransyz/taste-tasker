# Recipe Export — Ingestion Schema

Contract for importing Francis's recipe book into another app. The export is
regenerated weekly (Mondays) from the live book; this document describes the
file as produced, verified against the Dec 21, 2026 export (334 records). The
record count grows as new saves are pulled in — do not hard-code it.

## Files

The export is published weekly as a pull request to the GitHub repo
`phransyz/recipe-book-export`. Repo layout:

- `recipes.json` — full snapshot: a JSON array of recipe records, UTF-8.
  Always current as of the latest merged export. Use it to bootstrap a new
  importer or to recover from any missed updates.
- `deltas/YYYY-MM-DD.json` — one mutation file per weekly export, dated by
  export day. The incremental sync mechanism; see "Delta files".
- `recipes.csv` — flat view, one row per recipe, including an `equipment`
  column. For humans/spreadsheets.

This document, `MUSE-EXPORT-SCHEMA.md`, lives in the Feast Planner project
under `docs/integrations/`.

Locally, the same export is generated as `recipes-data-dump.json` /
`recipes-data-dump.csv` plus a standalone `recipe-book.html` page; the repo
names above are the published ones. Ingest the JSON (snapshot and/or
deltas); the CSV and HTML are for humans.

## Record fields

Every record has exactly these 11 fields:

| Field | Type | Notes |
|---|---|---|
| `id` | string | Stable primary key (Instagram media id). Unique across the file. Never reuse or renumber. |
| `title` | string | Never empty. |
| `creator` | string | Instagram handle, e.g. `"@kyungsoofit"`. Never empty. |
| `url` | string \| null | Link to the original reel. Present on all 334 records in this export, but handle null defensively. |
| `badge` | string | One of `full`, `video`, `ref`, `skip` — see below. |
| `chips` | string[] | Short metadata tags, e.g. `["559 cal", "50g protein", "Makes 6"]`. Often empty (99 of 334). Free text; parse defensively or display as-is. |
| `ingredient_groups` | object[] | `[{ "group": string, "items": string[] }]`. Group headings preserved from the source (e.g. "Burger Sauce"). This is the authoritative ingredient structure. |
| `ingredients` | string[] | Derived: `ingredient_groups` flattened in order. Verified equal to the flattening on all 334 records. Use for search/indexing; display from groups. |
| `steps` | string[] | Cooking steps, each kept whole, in order, unnumbered. Authoritative for method display and any cook-mode feature. |
| `method` | string | Derived/display form: steps numbered (`"1. ...\n2. ..."`) when steps exist. When `steps` is empty, `method` may hold a short reference note instead (the `ref` records) or be empty (`skip`). Do not parse steps back out of `method`. |
| `equipment` | string[] | Controlled vocabulary of appliances + key tools the recipe uses, e.g. `["oven", "sheet pan"]`. Empty when none identified (76 of 334 in this export; 38 of those are `ref` records, the rest mostly no-cook or reference-style recipes). See "Equipment vocabulary" below. |

Ingredient and step strings are human text with quantities embedded
(`"200g extra lean ground beef (raw weight)"`, `"½ tbsp yellow mustard"`).
There is no structured quantity/unit split in the export; a scaler/converter
must parse the leading amount itself.

## Equipment vocabulary

`equipment` tags come only from a fixed controlled vocabulary of appliances
and key tools — never free text. 258 of the 334 records in this export carry
at least one tag; 76 are empty. The 25 vocabulary terms actually present in
this export, with record counts:

| Term | Records |
|---|---:|
| `stovetop` | 136 |
| `oven` | 119 |
| `blender` | 38 |
| `air fryer` | 30 |
| `sheet pan` | 27 |
| `grill` | 20 |
| `smoker` | 15 |
| `baking dish` | 13 |
| `food processor` | 12 |
| `cast iron skillet` | 8 |
| `muffin tin` | 8 |
| `Dutch oven` | 7 |
| `hand mixer` | 3 |
| `roasting pan` | 3 |
| `microwave` | 2 |
| `pressure cooker` | 2 |
| `deep fryer` | 1 |
| `loaf pan` | 1 |
| `rice cooker` | 1 |
| `slow cooker` | 1 |
| `sous vide` | 1 |
| `springform pan` | 1 |
| `stand mixer` | 1 |
| `stockpot` | 1 |
| `waffle maker` | 1 |

Counts are per record (a record can carry several terms), so they sum to
more than 258. Later exports may include further terms from the same
controlled vocabulary as new recipes are tagged; importers should accept
any string in `equipment` but can rely on tags never being free-form
phrases.

## Badge semantics

Counts below are from the Dec 21, 2026 export (334 records).

- `full` (157) — recipe extracted from the reel caption, full fidelity.
  Groups always present; 7 have no `steps` (method text only).
- `video` (126) — recipe extracted from the video itself (no usable caption).
  Groups and steps always present.
- `ref` (51) — reference/explainer content, not a cookable recipe. 49 have
  no steps; 37 have no ingredient groups; `method` holds a summary note.
  Show as reference material or filter out of cooking views.
- `skip` (0 in this export) — not a recipe. No groups, steps, or method.
  Safe to drop at import, or keep hidden; either way don't surface in
  cooking views.

## Sync semantics

Two equivalent ways to stay current; pick per importer:

**Snapshot sync** — re-import `recipes.json` wholesale.

- Upsert by `id`. A record already present should be updated in place —
  fields can improve between exports (e.g. a `ref` can gain detail).
- The snapshot contains no deletion markers. A record missing from a newer
  snapshot was removed from the book (or unsaved); if the receiving app
  mirrors the book, treat absence as removal — but only after a successful
  full parse, never on a partial/failed fetch.
- Re-importing the same snapshot must be idempotent.

**Delta sync** — bootstrap from `recipes.json` once, then apply each
`deltas/YYYY-MM-DD.json` newer than your last sync, in date order. See
"Delta files" below. Removals are explicit there; no absence inference
needed.

Either way:

- Local state in the receiving app (favorites, notes, cooked history) should
  key off `id` and survive re-imports; the export carries none of it.
- Order of records is source order, not meaningful for display; sort in-app.

## Delta files

Each weekly export that changes anything adds one file,
`deltas/YYYY-MM-DD.json` (export date, America/Chicago). Weeks with no
changes produce no delta and no pull request. Format:

```json
{
  "generated_at": "2026-12-22T00:40:56Z",
  "base_count": 334,
  "result_count": 336,
  "added":   [ /* full records, same 11-field shape as the snapshot */ ],
  "updated": [ /* full records, replacing the stored record with that id */ ],
  "removed": [ "18398264680153497" ]
}
```

(That example is the real first delta, `deltas/2026-12-21.json`: 2 added,
0 updated, 0 removed.)

- `added` / `updated` carry complete records, not field-level patches.
  Apply both as upserts by `id`.
- `removed` carries ids only (tombstones). Delete or tombstone those
  records; local state keyed by `id` may be kept or dropped per app policy.
- `base_count` is the record count before this delta, `result_count`
  after; `result_count = base_count + added - removed`. Use them as a
  sanity check that no delta was skipped.
- Applying the same delta twice is harmless (upserts and deletes by `id`
  are idempotent), but deltas must be applied in date order — an `updated`
  record assumes the `added` from an earlier delta exists.
- If counts don't reconcile or a delta is missing, recover by re-importing
  the current `recipes.json` snapshot and resuming deltas from there.
- The first published snapshot (334 records, Dec 21, 2026) is the baseline;
  the first delta (`deltas/2026-12-21.json`, 334 → 336) is computed
  against it.
- Consume deltas from `main` only. Weekly exports arrive as stacked pull
  requests that merge in order, so delta files land on `main` in date
  order and are immutable once merged. Never sync from an `export/*`
  branch — its contents can still change before merge.
- A missing date is not a gap: no-change weeks produce no delta file.
  `base_count` reconciliation is the gap check, not the calendar.

## Importer sync algorithm (delta mode)

State the importer persists between runs:

- `records` — map of `id` → record (plus local state keyed by `id`).
- `last_delta` — filename/date of the newest delta applied, or `null`
  right after a snapshot bootstrap.
- `record_count` — `len(records)`, for reconciliation.

Bootstrap (first run, or recovery):

1. Fetch `recipes.json` from `main`; upsert every record by `id`; delete
   stored ids absent from the snapshot (mirror semantics) only after the
   full file parses.
2. Set `last_delta` to the newest delta filename present in `deltas/` on
   `main` (the snapshot already includes it), or `null` if none.
3. Record `record_count`.

Each subsequent sync:

1. List `deltas/` on `main` (GitHub contents API, or `git pull` and list
   the directory). Select files dated after `last_delta`, sorted by date.
   If none, already current — stop.
2. For each delta, in order:
   a. Verify `base_count == record_count`. If not, a delta was missed or
      state drifted: abort the delta path and re-bootstrap from the
      snapshot.
   b. Apply transactionally: upsert `added` and `updated` by `id`, delete
      `removed` ids.
   c. Verify `record_count == result_count` after applying. If not,
      roll back and re-bootstrap.
   d. Advance `last_delta` to this file only after the apply commits.
3. Surface the changes (below) from the deltas just applied.

Properties to rely on: applying a delta is idempotent; replaying from an
older `last_delta` converges to the same state; the snapshot plus all
deltas after it always equals the current snapshot.

### Leveraging the delta contents

- **New arrivals:** `added` is the week's new recipes — drive a "new this
  week" view, badge counts, or notifications from it instead of diffing
  snapshots. Titles/creators are in the records.
- **Incremental indexing:** only `added` + `updated` records need
  re-indexing (search, embeddings, thumbnails); `removed` ids are the
  purge list for indexes and caches. Everything else is untouched.
- **What changed:** `updated` records are whole-record replacements.
  Diff against the stored copy before overwriting if the app wants
  field-level change info (e.g. equipment tags gained, badge upgraded
  from `ref` to `full`, steps filled in).
- **Removals with local state:** `removed` is explicit, so the app can
  tombstone rather than hard-delete and keep favorites/notes keyed by
  `id` in case the recipe returns in a later `added`.
- **Audit/history:** delta files are the book's change log. `generated_at`
  plus the filename date give each change a timestamp; keep applied
  deltas if the app wants a history view.

## Example record (abridged)

```json
{
  "id": "18398264680153497",
  "title": "Big Mac Wonton Taco",
  "creator": "@kyungsoofit",
  "url": "https://www.instagram.com/reel/DXsMSNVDtVj/",
  "badge": "full",
  "chips": ["559 cal", "50g protein", "Makes 6"],
  "ingredient_groups": [
    { "group": "Ingredients", "items": ["200g extra lean ground beef (raw weight)", "..."] },
    { "group": "Burger Sauce", "items": ["1 tbsp light or fat free mayonnaise", "..."] }
  ],
  "ingredients": ["200g extra lean ground beef (raw weight)", "..."],
  "steps": ["Into a bowl combine the 200g extra lean ground beef, ..."],
  "method": "1. Into a bowl combine the 200g extra lean ground beef, ...",
  "equipment": ["stovetop"]
}
```

## Getting the file into the other app

- **Manual / AI chat:** upload `recipes-data-dump.json` (plus this schema).
  The weekly job keeps the file current, so always grab the latest.
- **GitHub repo (the standing setup):** the weekly job opens a pull request
  against `phransyz/recipe-book-export` with the refreshed snapshot and that
  week's delta file; PRs stack on the previous export PR while it is open
  and merge in order, oldest first. Importers read `main` only. The repo
  is public, so the raw files fetch without auth. If it is ever made private, fetch with a
  fine-grained, read-only bearer token scoped to that repo — stable
  address, version history, revocable.
- **Existing app with an import API/webhook:** push instead of pull — the
  weekly job sends the JSON to that endpoint using the app's API key.
  Nothing is hosted anywhere reachable.
- The Muse side cannot enforce auth: the book app can't be exposed with
  credentials, and Muse file links expire and open for anyone holding them.
  Any authenticated fetch therefore needs the file hosted outside Muse.
- Tokens are long random secrets kept in the receiving app's config, never in
  the export file, and rotatable if leaked. Read-only scope is enough.

## Acceptance checks for an importer

1. Parses the current export; record count matches the array length; all
   `id`s unique.
2. Re-importing the same file changes nothing (idempotent upsert).
3. `ref`/`skip` records don't appear in cooking views; null `url` doesn't
   crash rendering.
4. Grouped ingredients render with headings; steps render whole and in
   order (spot-check "Big Mac Wonton Taco" — 2 groups, numbered method).
5. A record removed from a later export disappears (or is tombstoned)
   without losing local favorites/notes keyed by `id`.
6. Every `equipment` tag comes only from the controlled vocabulary (see
   "Equipment vocabulary" — e.g. `stovetop`, `oven`, `air fryer`); no
   free-text equipment phrases appear, and an empty `equipment` list
   renders without error.
7. Delta sync: starting from a snapshot, applying each later delta in date
   order reproduces the current snapshot exactly (same ids, same records);
   `base_count`/`result_count` reconcile at every step; applying a delta
   twice changes nothing.
8. Delta importer: `last_delta` watermark persists across runs; a sync
   with no newer delta is a no-op; a forced `base_count` mismatch triggers
   snapshot re-bootstrap rather than partial application; `added` records
   surface as new arrivals and `removed` ids purge from search/indexes.
