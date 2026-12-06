# Rework V5.6 — Translation preparation (FR/EN remain active)

## Scope
This patch is development-only. It does not modify any file in `docs/`, enable
Italian or Spanish, change the language registry, or modify save tracking.
The baseline is V5.5 plus the V5.5.1 layout fix. The workspace source is the
current English runtime/dex and its existing translation sections, with French
references where the mapping is unambiguous. Italian candidates are taken from
Low Priority's `boundless-black-2-Data-main/data/i18n/it.json` (exact English
matches, or verified dictionary indices for types/categories), plus a draft
of the 146 keyed UI strings in `it-ui-draft-v56.json`. All are unreviewed.
Check terminology, custom forms, ability descriptions, language-specific
grammar and attribution/permission before publishing.

## Files
`tools/translations-v56/it/` and `tools/translations-v56/es/` each contain:
- `workspace.json`: fingerprint, source provenance and list of required files.
- `ui.json`: keyed messages, 31 map labels, 413 legacy interface strings.
- `dex.json`: species/form keys, move and ability IDs, types, categories,
  machine prefixes and evolution descriptions (edge index).
- `section-core.json`, `section-trainers.json`, `section-venues.json`,
  `section-key-items.json`, `section-level-caps.json`, `section-natures.json`:
  text, tail and existing textual attributes by original numbered slot.
- `domains.json`: map and tutor locations and shard color names.
- `review-zones.json` and `review-evolution-links.json`: additional English
  text inventory that still requires runtime integration; not a runtime pack.
- `coverage.json`: initial candidate/missing totals by file.

Each workspace has 15,502 review entries and 98,196 text-field targets,
including 7,811 review-only targets (zones and evolution links).
These are NOT counts of independent translations: repeated legacy text is
grouped by section and field, and every destination is listed in `targets`.
The 1,317 `data-q` search alias fields are excluded on purpose.

Italian: 7,350 candidate rows, 8,152 missing, zero approved.
Spanish: 15,502 missing, zero approved.

## Translator workflow (after merging to main)
Do not edit `english`, `french`, `id`, `kind`, `targets`, file order or source
fingerprint. For each row, check every target/context, then edit only
`translation`, `status` and optionally `origin`. Use:
- `missing` + `translation: null` if not translated;
- `candidate` + translated string when proposed but not reviewed;
- `approved` + translated string only after human review.
Preserve the exact placeholders such as `{count}`, `{name}`, `{noun}`, `{cost}`.
If a grouped row needs different translations depending on the target, leave
it unapproved and split the mapping during integration; do not approve a
translation that fits only some targets. Plain text only; no HTML markup.
`coverage.json` is the initial snapshot; the `validate` command calculates
fresh coverage after each edit.

Example (illustrative, no actual approval shipped):
```
"translation": "Hai catturato {name} cromatico?",
"status": "approved"
```

From the repository root in PowerShell:
```
node .\tools\translation-workspace.mjs validate .\tools\translations-v56\it
node .\tools\translation-workspace.mjs compile .\tools\translations-v56\it .\tools\translation-preview-it
```
The second command produces UI, dex, sparse section overrides, coverage,
`review-only.json`, and a disabled `registry-entry.json` with the correct
resource paths/hashes. It exports ONLY approved rows. The output must be a
new directory outside `docs/`. Neither command publishes or enables a language.
After merge, use the compiled files as staging inputs and verify all language
specific behavior before changing the registry. Do not copy `review-only.json`
as runtime data. Register the actual pack and update the registry hash only
in a separate, reviewed change. An additional third-language browser test
is required before enabling.

Generate a fresh workspace for a different language (or after source updates):
```
node .\tools\translation-workspace.mjs prepare es .\tools\translation-new-es
```
Optional external exact-English-keyed dictionary:
```
node .\tools\translation-workspace.mjs prepare it .\tools\translation-new-it "C:\path\to\it.json" .\tools\it-ui-draft-v56.json
```
A changed source fingerprint is rejected to avoid reusing slot IDs from an
older documentation revision. Preserve edited workspaces separately and
review/reconcile changed source rows before migrating them to the new one.
Do not overwrite a translated workspace.

## Remaining integration tasks
- Localize Explore Area's zone titles/methods/details while keeping every
  `id`, tracking `key` and `ref` intact. The current module selects FR/EN zone
  data rather than per-language zone overlays.
- Translate evolution descriptions and adapt evolution-item link aliases
  (currently keyed by French/English condition text).
- Audit search aliases in `explore-zones.js`, `js/pokemon-locations.js`,
  `profile.js` and `shiny-hunt.js` for English/French/localized Pokémon names.
  Localized names must never replace stable species/form or tracking keys.
- Audit untranslated compound labels, fallback labels, other static pages,
  and dynamic text not represented in the existing dictionary/patch slots.
- Complete and review the missing rows; the exact candidate matching is not
  a claim of full translation or linguistic accuracy. Review collaborator
  attribution and redistribution terms before release.
- Verify language-specific formatting, map links, save import/Auto-Sync,
  progression, mobile layout and actual browser switching. The current
  V5.6 does not claim full IT/ES browser compatibility.

## Release verification
```
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
node .\tools\validate-translations-v56.mjs
```
The last script is a release-snapshot test (expects no approved Italian
rows and an empty Spanish workspace). When actual translation starts,
use the generic `translation-workspace.mjs validate` command and replace
the snapshot test with release-specific expectations.

Development checks executed: all three commands pass; deterministic
regeneration of both workspaces (13 files each, byte-identical); approved-only
sparse compilation; rejection of stale source fingerprints, changed
targets, invalid placeholders, unsafe HTML and writes inside docs; isolated
VM test of actual I18N/dex adapters with a partial Italian pack and English
fallback, preserving numeric move data and all 1,317 Pokémon keys.
No full browser or Auto-Sync test was performed for V5.6. There are no
changes to the live site files.
