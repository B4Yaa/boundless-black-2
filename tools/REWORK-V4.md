# Rework V4 — Language registry and shared translation API

## What changed
- `docs/i18n/languages.json` declares the languages, UI packs, locale and fallback base.
- French and English stay enabled. Italian and Spanish are registered but disabled.
- `docs/i18n/fr/ui.json` and `docs/i18n/en/ui.json` hold 130 stable message keys and 31 map labels. Do not rename keys when revising the text.
- `BB2_I18N.t(key, params)` is the shared keyed translation API. `BB2_I18N.locale` is used for dates and numbers; `BB2_I18N.domain(category, english, french)` allows a domain dictionary lookup.
- `BB2_T` still adapts the 413 legacy English UI entries. The V3 numbered HTML patch files, Pokédex and zone catalogue are unchanged; `BB2_EN` remains the English compatibility data object even for future languages inheriting English.
- Existing FR/EN HTML patches remain lazy-loaded. Optional per-section overlays use the same numbered slots and may override text only within the existing field schema. No language changes save IDs, zone keys, auto-detection or localStorage keys.
- The V4 registry adds two small requests (registry + selected UI pack); a French visitor does not load English or candidate dictionaries.

## Collaborator dictionary workflow
`tools/import-language.mjs` adapts English-keyed dictionaries in the format used by Low Priority's Italian documentation. It writes review-only outputs: a UI candidate, a coverage report, and a Pokédex text candidate mapped to our own move/ability IDs and stable Pokémon form keys. It only uses exact English matches, including the source's `_baseSpecies` list (verified unchanged names). It does not execute translation regex patterns, infer names, edit game stats, or activate a language.

The outputs from the supplied Italian repository are in `tools/i18n-candidates/`. They are not loaded by the website. Credit: Low Priority, Boundless Black 2 Data, `data/i18n/it.json`. Review the original terms and contexts before applying them, especially ability descriptions and alternate forms.

For a new source dictionary:
```
node tools/import-language.mjs <source.json> es tools/i18n-candidates
```

After review, create `docs/i18n/es/ui.json` (or `it/ui.json`) using the candidate format:
- `messages`: stable keys from `i18n/en/ui.json`; preserve placeholders such as `{name}`.
- `ui`: optional overrides keyed by the original French source string, for legacy `BB2_T`.
- `map`: optional overrides keyed by original French map labels.
- `domains`: optional English-keyed dictionaries. V4 uses this for map location names and tutor UI; other domain data is staged for V5.
- Missing fields inherit the English base. Do not put HTML into fields unless the existing legacy UI key specifically requires trusted markup.

Register a reviewed pack without activating it:
```
node tools/register-language.mjs es i18n/es/ui.json Español es-ES
node tools/validate-architecture.mjs
```
`--enable` explicitly exposes the language in the selector. **Do not enable it for production yet.** The current renderer still uses French HTML and English numbered patches / translated data. The ID-mapped catalogue candidates are not wired into the live Pokédex; the full common data model and translation mapping belong to V5. For reviewed sparse HTML patches, `sections` in a language entry may refer to hashed JSON files for `core` and individual lazy sections, but this is transitional and not a substitute for structured ROM data.

## Validation
```
node tools/validate-architecture.mjs
node tools/validate-i18n.mjs
node tools/serve-local.mjs
```
Verify both French and English, profile, manual and imported tracking, search, map, lazy sections and Shiny Hunt. The validator also tests an isolated synthetic Spanish language, English fallback, placeholders, and sparse overlays. It does not change the production registry.
