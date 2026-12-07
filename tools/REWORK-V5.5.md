# V5.5 — Items, TMs/HMs and shard Move Tutors

## Installation

Apply this overlay at the root of the validated V5.4 branch. No ROM extraction is required.
Run:

```powershell
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
node .\tools\validate-items-v55.mjs
```

Open the existing local server at http://127.0.0.1:8000/docs/ and refresh with Ctrl+F5.
If it is not running, use `node .\tools\serve-local.mjs`.

## Provenance and scope

ROM: Boundless Black 2 v1.0.9, SHA-256 `842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b`, extractor V5.1.2.
The Pokédex and item source export hashes were checked against the extraction manifest.
Tutor groups, costs and compatibility were cross-checked against the supplied Low Priority archive.
Its location labels are guide data, not script-derived positions; access conditions were not verified in-game.

- 126 machines (119 TM, 7 HM): code, move ID, item ID; all existing acquisition descriptions retained.
- 439 existing item cards; 420 uniquely matched to ROM item IDs by exact English label and non-conflicting known terrain IDs. 19 remain unresolved (including cheat entries and compound or ambiguous names).
- 60 distinct shard-tutor moves, 4 groups, 12,181 compatibility entries across 1,172 non-inheriting Pokédex records. 1,164 records match the collaborator catalogue; battle-form inheritance remains unchanged.
- 5,049 extra TM flags across 494 records, also present in the collaborator catalogue. These are not enabled in the current Pokédex, pending validation of gameplay behavior. No historical compatibility removed.
- Special tutors, location/price and script extraction beyond shard-tutor tables remain outside scope. The audit retains collaborator special-tutor candidates.
- No changes to item flags, tracking keys, zone data, save reader, historical fragments or progression formulas.

## Regeneration

`node tools/build-items-v55.mjs <new output folder>` regenerates the runtime catalogue and audit from the checked-in V5.2 ROM details, existing accepted V5.2 catalogue, and frozen V5.5 reference. It refuses to overwrite an existing folder or write inside docs. The reference records the source snapshot and collaborator archive fingerprint. A new ROM requires a reviewed refresh of these inputs; the tool deliberately rejects mismatched source references.

## Validation

Architecture, ROM pipeline, Pokédex, trainer, wild and item validators passed.
Chromium FR/EN with simulated fetches and images disabled: startup, all 13 main tabs, 126 machine links, 60 tutor cards, shard filtering, Pokémon search, compatible-Pokémon links to Pokédex, item card mapping, legacy evolution links, Trainer/Explore Area, Shiny Hunt, lazy loading, retry, and real save import (`apresombre2.sav`: 60 caught, 302 trainers, 224 items, 10 badges, 20.59%).
The Windows browser, real Auto-Sync, images and mobile rendering still need user verification.
