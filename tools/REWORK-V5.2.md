# Rework V5.2 — shared Pokédex catalogue

## Installation

Apply this patch over validated V5.1.2 on `refactor/data-architecture`.
Do not delete the previous JSON files: the trainer audit and V5 pipeline still use
them as immutable historical references. No ROM file or save file is included.

```powershell
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
node .\tools\serve-local.mjs
```

Open http://127.0.0.1:8000/docs/ and use Ctrl+F5. If the existing server still
runs, use it rather than starting a second one. The architecture validator
also runs `validate-pokedex-v52.mjs`.

## Runtime

- `docs/data/dex-game.json`: 1,317 stable species/form entries, shared numeric
  move data (919 records, including signed priority), 413 ability IDs and
  649 evolution link endpoints.
- `docs/i18n/fr/dex.json`, `docs/i18n/en/dex.json`: names, type/category labels,
  translated ability descriptions and historical evolution conditions.
- `docs/js/dex-catalogue.js`: adapter generating the existing `dexdata` shape.
  It updates the existing table cells from the shared catalogue while
  retaining sprite markup and tracking IDs.
- `docs/i18n/en-runtime.json`: legacy English non-Pokédex data only.
- Old `data/pokedex.json`, `i18n/en-core.json`, `i18n/en.json` are kept for
  comparison; the new startup does not fetch them. All 73,675 translation
  slots remain intact. Deferred sections are unchanged.

## Source and audit

Verified V5.1.2 snapshot, ROM SHA-256:
`842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b`.

1,317 stats/type matches, 1,172 independently displayed learnsets, egg lists
and ability displays match after deduplication of equivalent ability slots.
145 forms retain inheritance links, including 128 deliberate historical
battle-form ability overrides. All 644 displayed moves have matching numeric
attributes; the other 275 raw move records are retained, not exposed as new
localized moves. The 326 translated ability records remain unchanged.
The extractor's raw personal bytes and raw move bytes were independently
cross-checked against the decoded fields.

The 494 TM/HM differences comprise 5,049 additional decoded compatibility
flags, zero removals. V5.2 keeps the original verified subset in the UI;
the extra flags are review candidates, not proven in-game compatibility.
All 649 historical evolution links and their localized conditions are
preserved. The simple-level audit finds 343 method-4 records matching level
and target, one alternate method (Nincada to Ninjask, method 14, level 20),
and 305 other conditions not interpreted. This is not a full evolution-script
validation.

`tools/rom-dex-details-v52.json` preserves decoded raw slots, learnsets,
TM/HM bits, tutor bits, evolution methods/parameters, egg moves and ROM English
labels. `tools/pokedex-audit-v52.json` contains the explicit discrepancies.
These are not fetched at startup.

## Future rebuilds

```powershell
node .\tools\build-pokedex-v52.mjs "C:\path\to\extraction-folder" ".\tools\pokedex-preview"
```

The input must be a complete manifest-bearing V5.1.2 extraction. All source
file hashes are checked. The destination must be a new directory outside the
live docs and source snapshot. It receives a preview of the regenerated
catalogue, labels, report, and updated manifest. The tool never writes to the
live site. Review the report and differences before copying any preview files;
the current regression validator intentionally pins the accepted ROM and
reference display. A future ROM update may require mapping review, new labels,
and updated acceptance tests. It must not be published automatically.

## Future languages

Italian sparse candidate `tools/i18n-candidates/it.dex.v52.candidate.json`
uses the V4 candidate mappings from Low Priority. It contains 1,105 Pokémon
names, 644 move names, 326 ability names. The catalogue adapter accepts a
sparse pack (schema 1, pokemon/moves dictionaries, abilities name/description,
types/cats/evolutions indexed by existing keys). Missing strings fall back
to the base language. A future language registry entry may specify `catalogue`
as a normal `{path, sha256}` resource. Full localization of historical fragments,
search aliases and descriptions remains part of V5.6. IT/ES stay disabled.

## Validation performed

Node syntax and architecture, old pipeline validation, FR/EN exact display
equivalence (excluding the new internal priority field), source manifest
verification, deterministic preview rebuild, sparse catalogue fallback.
Chromium isolated page with simulated HTTP resources: both languages,
1,317 rows, Bulbasaur and Mega Venusaur details, all tabs, lazy loading and
retry, item deep link, Explorer area, Shiny Hunt dialog, real save import
(apresombre2.sav: 60 caught, 302/758 trainers, 224/591 items, 10 badges,
20.59% global completion), no page exceptions. Actual image assets, Windows
browser file permission/Auto-Sync and visual mobile test remain user tests.
No tracking key, script, save reader, or rule changed.
