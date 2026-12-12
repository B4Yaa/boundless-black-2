# Incense breeding — ROM audit

## Native evidence
- Compared user-provided original Black 2, BB2 v1.0.9 FR and EN ROMs, and the v1.0.10 EN native export (`story.rar`, event manifest ROM SHA-256 `0461a6c1d68633d9dbe8fc842134d6373cb6221999abfd9881f084dfb1c0d9fc`).
- Overlay ARM9 36, RAM base `0x0217F600`, decompressed length 352672 bytes. In v1.0.10 the raw overlay hash matches the native index (`937d039edff229c305edfbdfd671b6d03799b9fd9d1635c4637d6ea93a08e252`).
- Table `0x021D217C` (overlay offset `0x52B7C`): nine nonzero 12-byte rows, three zero rows. Identical bytes in all four inputs; SHA-256 `422692a4c88c1df3d903a3e0d5396c3de86bcafb8259679296b53f1cb6c44a25` (nine rows).
- Routine `0x021BDCD0` (offset `0x3E6D0`), including literal pointer, identical in all four inputs; SHA-256 `15e6868761ddd04553e4e7a4cf5476e808577c8eef489fc6cc6f1d3886c5536f`. Call site `0x021BDAA0` unchanged. The routine compares the initial egg species with column 1, compares both parents' held item (field 6) against column 2, and writes column 3 only if neither matches. This is a static native-code finding, not an emulator hatch test.
- The item IDs are BB2's actual IDs, not a generic online item list (Sea/Lax are 254/255). Names cross-checked against the current team-names catalogue.

| Baby species | Item ID | Without incense |
| --- | --- | --- |
| 298 | 254 | 183 |
| 360 | 255 | 202 |
| 439 | 314 | 122 |
| 438 | 315 | 185 |
| 446 | 316 | 143 |
| 458 | 317 | 226 |
| 406 | 318 | 315 |
| 440 | 319 | 113 |
| 433 | 320 | 358 |

## Purchase
- v1.0.9 FR/EN: `a/2/8/2` NARC member 22 contains all nine item IDs, byte-identical to original Black 2.
- Driftveil City market, map 105, script archive `a/0/5/6` member 210, script entry 3 (offset 553), message 24 and standard shop call 10110 with argument 16. The v1.0.9 FR and EN script block matches the v1.0.10 EN decoded export; its dialogue bank 124 identifies a former Team Plasma member selling incense. No price or badge requirement is claimed. The v1.0.10 shop inventory itself was not independently extracted in this pass.
- Ordinary forms of the documented parent families are linked; regional-form-specific outcomes are not asserted.

## Documentation
- Nine baby entries get a dedicated breeding card even if a direct encounter exists. Other encounter methods and generic breeding are unchanged.
- Four languages, cache fingerprints and manifest metadata updated. No save/ROM changes, no catalogue entries added (the location is written directly in the Pokédex).
- Automated VM tests use actual Pokédex data and four UI dictionaries; browser and in-game hatch/purchase remain for user validation.
