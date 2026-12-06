# Post-V6 Fix 2 — Full moveset audit and Li/Jehan tracking

## Scope and evidence
The V5.1.2 verified export for the 536,870,912-byte v1.0.9 ROM
(SHA-256 `842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b`) was checked against its manifest, including all nine files.
All candidate records were cross-checked against the original `trainers_unified.json`.
No public guide was used as the moveset source.

* 3,026 trainer and 1,677 venue Pokémon cards, including alternate starters and difficulty variants.
* 1,237 scenarios (899 trainers, 338 venues), 4,590 explicit records and 113 derived estimates already concordant with the guide.
* 97 trainer and 29 venue cards corrected on top of V5.3's existing 79; 205 differing cards versus original fragments.
* Exact party order, species/form, raw level and identity/tracker or matching pool used. Identical duplicate records may be resolved by move consensus without asserting a unique identity.
* PWT pools use their ordered roster and ace; Driftveil groups use unique contiguous set records; generic group of 41 trainers uses unique exact displayed records. Subway boss pools matched separately.
* 160 venue articles contain no ordered Pokémon card; no invented movesets were added for these.
* Two unique exact roster/level matches have translated names different from internal ROM names. Neither changes moves or tracking.
* Four moves absent from the legacy dex dictionary are displayed using existing FR guide labels and the exact ROM EN label/type. No new dex/i18n keys.
* The complete reviewed association, previous move IDs and raw record evidence are in `tools/trainer-move-audit-v2.json`.

The legacy V5.3 catalogue is preserved for historical validation. The site fetches the new `trainers-verified.json` only once, lazily when the trainers/venues tab is opened. Do not copy a new ROM export over these reviewed mappings: re-audit the matching and raw slots first.

## Jehan / Li
Key `trainer:tour-chetiflor:ancien-jehan:1`, ROM trainer 1081, normal regional win bit absent.
The available older/incomplete ROM contains field script 1501 in NARC `a/0/5/6` (script SHA-256 `46e88483f9130d672d99e25b580d5cf49394cdca11d7b47f3ad2356496085ca1`).
The script checks reward flag `0x3476` at offset 36 and sets it after the battle and reward branch at offset 184.
The current supplied save (active extension sequence 148) has the flag set, but the normal win bit is absent. Two earlier saves had neither.
The verified v1.0.9 extraction does not export field scripts, and the available older ROM file is incomplete and has different trainer moves, so do not claim a byte-identical v1.0.9 script archive.
The new rule is restricted to that one tracking key; direct win-bit detection remains valid. Existing localStorage keys and denominator unchanged.
Reimport or resync the save after updating (the reader revision marks old parsed snapshots stale).

## Validation
`node tools/validate-release-v6.mjs`
`node tools/validate-trainer-moves-v2.mjs`
Optional: `node tools/validate-trainer-moves-v2.mjs "<verified extractor output directory>"` to cross-check every raw record against the exact manifest-verified export.
The release baseline approves only the targeted profile/save reader change on top of the prior fix; the old profile hash used by the V5.3 historical audit remains pinned to the original V6 baseline.
