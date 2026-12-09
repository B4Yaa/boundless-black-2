# Spanish localization V3 — review only

Apply on top of V2, at repository root. No live language activation or docs changes.

- 1,704 additional candidate rows, 3,202 target fields compared with V2.
- 97,146/98,606 target fields have candidate translations (98.52%). No rows approved yet.
- All key-items and review-zones rows now have candidates; all core rows except the context-dependent Grass group have candidates.
- TM/HM labels and item alt labels use matched reference names where available; custom costume names are composed from the existing Spanish form labels. Event instructions, prices, floor labels, and acquisition conditions are Spanish drafts of the BB2 source. Trainer class labels and named characters are draft translations, not independently verified against original Spanish trainer text banks. Ordinary NPC names retained inside composite labels remain subject to review.
- 1,460 targets still missing: 769 context-dependent Grass/Psychic slots already in the V2 per-slot review file, 16 HTML-bearing legacy slots already in the V2 HTML review file, and 675 other trainer/venue slots. `spanish-v3-unresolved.tsv` lists the latter, with source slot IDs. The TSV does not include all candidate names that still need linguistic review.
- No new runtime files, no gameplay changes, no existing V2 candidates overwritten. All 102 supplied docs files verified byte-for-byte unchanged against original source archive.

Validation: workspace validate, existing FR/EN/IT i18n validator, asset fingerprints, data validator passed. Spanish remains disabled; runtime integration and four-language browser tests are pending. The workspace validator checks source structure, placeholders and coverage, not linguistic accuracy. The reference package contains names for species, moves, items, abilities and locations, but not a full BW2/HGSS trainer-name text bank. To localize ordinary trainer names faithfully, obtain an aligned English/Spanish trainer-name export for the relevant games (or decide to retain the actual BB2 ROM names). Do not infer ordinary NPC names from English spelling.
