# Spanish localization V6 — local preview only

Apply on `feat/spanish-localization` over V5. ES is enabled in the local branch registry, not published. All 98,606 candidate targets are represented in runtime packs; no workspace status has been changed to approved. Contextual overrides are applied V2, V4, V5 in that order. HTML-bearing legacy translations retain the original tags. Spanish zone labels use a separate runtime pack, with all non-text fields verified against the English base. Original FR/EN/IT packs and game data are untouched. Extra move labels, item and place aliases use the supplied dictionaries and explicit supplemental drafts. Landing and credits have an ES-only text adapter, using the existing saved language or browser locale; existing other-language behavior is unchanged.

## Checks executed
- `node tools/validate-spanish-preview.mjs`: 98,606 targets, registry hashes, 161 zones and unchanged non-text fields.
- `node tools/validate-architecture.mjs`: passed, including data, i18n, catalogue, trainer, wild and item validators. Updated obsolete disabled-language assertion in V5.2 validator to check enabled overlays against the same gameplay data.
- `node tools/test-calc-integration.mjs`: four languages, same damage roll array, 1,317 species/forms, 657 moves.
- `node tools/test-save-integration.mjs`: synthetic party/PC read-only decoding.
- `node tools/update-assets-v6.mjs --check`: passed.
- `node tools/translation-workspace.mjs validate tools/translations-v56/es`: passed; grouped missing rows are intentionally handled by contextual/HTML overrides.

## Remaining validation
Browser navigation in the execution environment was blocked by administrator policy; the supplied snapshot also excludes binary sprites and screenshots. No visual or real-save browser test is claimed. Verify on the user's full local repository: automatic ES detection, all tabs including lazy sections, search and evolution links, map, save import and language switching with progress retained, shiny tracker, calculator trainer selection and OBS. Some custom or unverified names are retained; abbreviated/custom item and place labels and landing/credits copy need linguistic review. Older historical release validators contain stale assumptions from before Italian was enabled; not used as release certification. Do not merge or publish until local tests and Spanish-language review are completed.
