# BB2 — Rework V2 (JavaScript & CSS modularization)

Apply on the `refactor/data-architecture` branch after the validated V1.
Extract this archive at the repository root, accepting replacement of existing files.
No data files or save-tracking modules are replaced.

## Checks
From the repository root:
```
node .\tools\validate-architecture.mjs
node .\tools\serve-local.mjs
```
Open http://127.0.0.1:8000/docs/ and refresh (Ctrl+F5).
If the server is already running, a refresh is sufficient.

## Design choices
- Move the eight executable inline scripts and six inline CSS blocks to
  `docs/js/` and `docs/css/`, retaining the original classic-script execution
  order and stylesheet cascade. The navigation script's global bindings are
  intentionally preserved for the existing modules.
- Retain the current independent profile, save reader, item, exploration,
  map and shiny-hunt modules at their existing paths. This preserves relative
  resource URLs, storage keys and compatibility.
- Shared `BB2Core` helpers: HTML escaping, exact dictionary lookup, manifest
  resource loading with hash-versioned URLs, in-flight request deduplication
  and retry on failure. The manifest itself is refreshed with `cache: no-store`.
- The collaborator's `Boundless Black 2 Data` repository (provided ZIP)
  inspired the manifest loading and dictionary lookup helpers; the escaping
  function is also used in its HTML pages and was already present in our dex
  code. The helpers are adapted to the V1 manifest and FR/EN schema.
- The collaborator's page-specific translators, structured trainer renderer
  and battle statistics functions are not imported yet: their data schemas
  differ from the current validated data. No new ROM exports are substituted.
- All sections still load at startup. Lazy loading and a universal multilingual
  data model are separate stages, not claimed by this patch.

## Validation performed
- Node syntax, script order, asset paths, data integrity and shared helper tests.
- Isolated Chromium startup in FR and EN with simulated resource loading,
  the actual V1 data, the existing independent modules, and V2 scripts.
- All 12 tabs in the main tab bar activated successfully in both languages;
  Shiny Hunt opened; actual `apresombre2.sav` imported in both languages.
  Result: 60 caught, 302 trainers, 224 items, 10 badges, 20.590230664857533%.
- The local HTTP server, physical controller, Auto-Sync and final browser
  appearance still require validation on the user's machine.
