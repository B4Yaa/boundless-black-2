# Rework V3 — lazy loading

Apply this overlay only to the validated Rework V2 branch (`refactor/data-architecture`).
No existing files need to be removed.

## Startup and deferred sections

`data-loader.js` reads the versioned manifest, then starts only the core catalogues and
fragments required by the existing progress, map and Pokédex cross-link systems.
The trainers, venues, key-items, level-caps and natures fragments are mounted on demand.
`BB2Lazy.ensure(id)` deduplicates concurrent requests; `onMount(id, fn)` registers
section-specific initialization. A failed network request can be retried from the
section. If a mount hook fails, reload rather than attaching duplicate handlers.

The area explorer requests trainer teams before building a zone containing trainers.
Trainer stats are calculated from tracking keys without requiring the trainer DOM.
The profile's trainer shortcut waits for the trainer tab to mount.

`i18n/en.json` remains the canonical full English dictionary. The new core and
section JSON files contain the exact same translation slots. The runtime only loads
the required partitions. The validator verifies hashes, partition equality and coverage.

## Validation

From the repository root:

```
node tools/validate-architecture.mjs
node tools/serve-local.mjs
```

Open http://127.0.0.1:8000/docs/ and refresh.

Raw startup catalogue/fragment bytes (excluding manifest, JS, CSS, images and network compression):

| Language | V2 | V3 |
| --- | ---: | ---: |
| French | 10325940 | 3516878 |
| English | 13844750 | 5285834 |

The browser tests used Chromium with simulated fetch responses and the actual
documentation scripts and data, in both languages. They covered startup requests,
profile/manual save import (apresombre2.sav), the shiny hunt dialog, trainer tracker,
search, evolution item link, error/retry for venues, navigation, natures,
and a zone with a trainer opened directly after startup.

Real network timing, full mobile rendering, physical controller inputs and live
Auto-Sync must still be checked in the local server/browser environment.

The old full dictionary and data fragments are retained unchanged; no save-reader,
item/trainer detection rules or progress storage keys were intentionally changed.
