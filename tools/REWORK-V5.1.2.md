# V5.1.2 — ROM pipeline and trainer audit

This patch is extracted at the root of the documentation repository, on
`refactor/data-architecture`. It contains only development tools. No `docs/`
files, tracking keys, save parsing rules or existing `tools/rom-data/` snapshot
are replaced. The extractor itself belongs outside the repo.

## Commands (PowerShell, repository root)

    node .\tools\validate-architecture.mjs
    node .\tools\validate-rom-pipeline.mjs

Set the path to the output of the standalone extractor or its `recheck` command:

    $export = "$env:USERPROFILE\Desktop\BB2_ROM_Extractor_V5.1.2\output\recheck-v512"
    node .\tools\validate-rom-pipeline-v512.mjs "$export"

Build a candidate and audit the existing documentation:

    $candidate = "$env:USERPROFILE\Desktop\BB2_V512_Candidate"
    node .\tools\rom-pipeline.mjs build "$export" "$candidate"
    node .\tools\rom-pipeline.mjs verify "$candidate"
    node .\tools\audit-trainers.mjs "$candidate" "$env:USERPROFILE\Desktop\BB2_V512_Trainer_Audit.json"

Choose new output paths if the defaults already exist. No automatic publication.

## Changes

- Validate the complete extractor manifest when present. Retain the original
  ROM fingerprint, extractor version and offline/fresh generation provenance.
- Preserve exact numeric move/item IDs, raw explicit move slots and levels.
  Legacy exports without a manifest still use the original name-based fallback.
- Shared-personal forms are display candidates only: keep actual species/form
  IDs for Sawsbuck, Gastrodon, and Deerling. No progression or sprite remapping.
- Audit the existing guide using the literal trainer tracking map, zone refs,
  translated trainer identity and ordered Pokémon labels matched via the
  stats/types-checked Pokédex mapping. Variant or mismatched cards stay unresolved.
- Compare only explicit ROM moves for guide entries with uniquely resolved
  guide moves. Retain raw levels and guide difficulty deltas separately.
- Location candidates are from the existing guide, not from ROM script decoding.

## Validation with the supplied V5.1.1 snapshot, offline rechecked in V5.1.2

Native pipeline: 14,800 move IDs (13,621 explicit, 1,179 derived);
1,030 held item IDs. All 3,727 party members map to personal records or
shared-personal display candidates. 2 trainer shared-personal form
occurrences and 9 wild occurrences (all Deerling) identified.

Guide audit: 589 tracking keys, 362 accepted location candidates,
175 identity/party mismatches, 52 without a direct tracking ID.
1,167 members compared; zero base-level mismatches; 52 explicit moveset
differences across 51 trainers, 1,045 exact explicit moveset matches.
Albert #1002: guide slot 4 Psychic (94), ROM Thunder Wave (86).
The guide base levels 82/82/83 match the ROM, with difficulty delta +4
(Challenge 86/86/87).

The legacy V5 snapshot was rebuilt byte-for-byte from its original inputs.
Native validation: PASS, including input tamper rejection and preserving IDs,
slots, forms, items and raw levels. No browser/runtime change.

Remaining limitations: no actual ROM field-script location extraction; missing
ability values remain unresolved; derived moves remain candidates; 128 ability
set and 145 learnset differences remain for V5.2 review. No automatic patch to
the documentation. The full fresh V5.1.2 ROM run and Windows GUI were not retested.
