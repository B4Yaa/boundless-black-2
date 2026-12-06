# Rework V5.4 — Wild encounters and locations

Patch for the validated V5.3 branch `refactor/data-architecture`. Extract at the repository root.
No extractor update or new ROM extraction required.

## Source and matching

Verified V5.1.2 export from the English v1.0.9 ROM (SHA-256:
`842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b`).
All nine source manifest hashes were checked before generation.

- 161 existing documentation zones, 386 explicit encounter methods, 410 method/season checks.
- 3,390 existing wild encounter rows matched, with no numerical level corrections.
- 212 of 219 ROM encounter tables referenced; seven unassociated tables are
  55–60 (Reversal Mountain) and 105 (Route 4). They are preserved in the raw
  archive without adding new guide sections.
- 183 existing same-as-method shortcuts verified against raw slots.
- 276 rows (273 fishing, 3 rippling fishing) differ from the extractor's
  hard-coded slot weights. Do not treat those weights as ROM-read probabilities.
  Existing displayed percentages are retained.
- 18 of 20 Hidden Grotto records have unique candidate matches by species set
  and minimum levels. Raw upper level values exceed the guide maximum by one
  in all 58 displayed rows. Preserve the existing display until the runtime
  upper-bound rule is verified. Grotto IDs 14 and 15 remain unassigned.
- No changes to the historical fragment, season labels, sprites, location
  order, translation slots, profile save reader or progression keys.

The runtime adds ROM species/form metadata and uses verified level ranges.
The Pokédex location index uses the mapped Pokédex key for verified wild rows;
the historical guide remains the presentation layer, including all grotto rows.
The additional startup catalogue is 448,972 bytes uncompressed; deferred
trainer/venue/other sections still load on demand.

## Files

- `docs/data/wild-game.json`: verified runtime catalogue.
- `docs/js/wild-catalogue.js`: validate and apply data before legacy scripts boot.
- `tools/wild-rom-v54.json`: full structured raw export, development only.
- `tools/wild-audit-v54.json`: matching coverage, weight discrepancies, grotto
  candidates, shortcut checks and unresolved evidence.
- `tools/build-wild-v54.mjs`: regenerate a preview from a verified ROM snapshot.
- `tools/validate-wild-v54.mjs`: integrity, mapping and ROM slot checks.

## Test

```powershell
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
node .\tools\validate-wild-v54.mjs
```

If the local server is not running, `node .\tools\serve-local.mjs`.
Open `http://127.0.0.1:8000/docs/` and refresh with Ctrl+F5.

To regenerate into a separate, new directory (never overwrites live files):

```powershell
node .\tools\build-wild-v54.mjs "C:\path\to\extraction" ".\tools\wild-preview"
```

For a new ROM, first regenerate and review the V5.2 Pokédex mapping.
A preview of changed species sequences and ambiguous associations requires
manual review before publication.

## Development validation

- All architecture, original translation integrity, V5.2, V5.3, V5.4 and
  ROM pipeline validators passed with Node 22.16.0.
- Two independent preview generations produced byte-identical catalogue,
  archive, audit and manifest.
- Chromium FR/EN simulated network tests passed: 161 routes, 3,390 mapped rows,
  58 preserved grotto rows, Pokédex links, 1,317 Pokédex entries, profile/shiny
  tracker, imported save, Route 32 trainer clone and difficulty, lazy loading
  of all 5 sections and retry on error.
- Save `apresombre2.sav`: 60 caught, 302 trainers, 224 items, 10 badges,
  20.59% overall, in both languages.
- The test environment disables images and mocks network, localStorage and
  history navigation. Actual browser rendering, live Auto-Sync, seasonal
  filter interactions and mobile appearance still require local verification.
