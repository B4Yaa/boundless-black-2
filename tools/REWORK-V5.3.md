# Rework V5.3 — trainer teams and venues

This is a patch for the validated V5.2 on refactor/data-architecture.
Extract at the repository root, not in the ROM extractor folder.
No extractor rerun or dependency installation is required.

## Runtime
The historical FR HTML and EN translation slots are unchanged. `trainer-catalogue.js`
validates the original party/card structure and mounts the ROM-backed move IDs
using the V5.2 localized move and type catalogue before existing lazy-mount hooks
run. The shared `trainers-game.json` is fetched only when Trainers or Venues are
opened and cached in memory. The original HTML is the fallback for all unmatched
or deliberately deferred parties. The old move labels on a matched card are
replaced only when the explicit ROM slots and labels are verified.

- Trainers: 492 matched parties, 1,655 members, 1,565 explicit movesets, 65 differences.
- Venues: 119 matched parties, 419 members, 393 explicit movesets, 14 differences.
- 79 derived and 37 unresolved explicit movesets are left unchanged.
- 362 trainer parties are constrained by their existing tracking ID; the other
  130 trainer and 119 venue matches use unique exact name, class, ordered form
  labels and raw levels. This is not a decoded ROM location mapping.
- No changes to tracking keys, profile reader, levels, difficulty, save flags,
  held items, abilities, natures, IVs, EVs or legacy variants.
- 5,247 active and 888 empty facility set records are archived in
  `tools/facilities-rom-v53.json`. Randomized pools and tournament identities
  are not published as new teams until their identities can be resolved.
  The venues updated at runtime are exact regular trainer party matches.
- Source: verified V5.1.2 extraction of the EN v1.0.9 ROM
  SHA256 842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b.

## Tests
```
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
node .\tools\validate-trainers-v53.mjs
```
Run `node .\tools\serve-local.mjs` if not already running; Ctrl+F5 in the browser.
Test Route 32, Albert/Roméo, in all three difficulty modes; the fourth move
of Klefki/Trousselin is Thunder Wave/Cage Éclair, levels 78/82/86.
Test the Route 32 Explore Area card, regular venue variants and the FR/EN selector.
Chromium isolated tests with simulated HTTP and disabled images passed in both
languages. They checked 771 trainer cards, 441 venue cards, 65/14 differences,
all explicit trainer move names/type labels, difficulty and the Route 32 clone,
the reference save (60/302/224/10; 20.59%), navigation, search, shiny hunt,
and lazy loading with one shared catalogue request. Actual Windows Auto-Sync
and visual/mobile checks remain to be performed by the user.

## Future regeneration (preview only)
```
node .\tools\build-trainers-v53.mjs "C:\path\to\extraction" ".\tools\trainer-preview-new"
```
Use a new preview folder. For a different ROM fingerprint regenerate and review
the Pokédex first, so that move/type data and teams come from the same ROM.
The builder verifies the extractor manifest, creates a candidate pipeline
snapshot, compares historical guide parties and writes preview files plus a
report. It does not replace live docs. Review the report and update the
acceptance counts before publishing a different ROM. Old fragment and
translation hashes, and tracking reference hashes, are checked by the validator.
