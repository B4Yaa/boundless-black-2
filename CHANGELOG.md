# Documentation rework

## Faster Live Sync and live battle calculator

- Download the updated Windows companion from the Profile to get faster updates and live battle tracking. Brief partial reads now keep the connection label and Living Dex stable.
- The calculator follows both teams in supported battles, including HP, PP, status, stat changes and switches. It tracks hazards such as Stealth Rock and marks inferred effects.
- Battle advice covers damage, turn order, switch options and estimated opposing moves. Predictions use trainer settings, speed, HP and setup or status conditions. They exclude status moves during Taunt and show ties.
- Improved trainer tracking on Route 34 and other scripted battles. Observed wins against Red and all six Pokémon Breeders persist across rematches. Route 10 has a shortcut to mark all seven trainers defeated.
- Added 38 item objectives, including the Big Nugget in Nature Preserve.
- Updated calculator labels and translation support across French, English, Italian, Spanish and Japanese.

## Japanese translation (JA)

- Added Japanese as the fifth documentation language, with the original translation pack contributed by Metamon (めたもん).
- Integrated Japanese across the Pokédex, encounters, trainers, battle facilities, items, TMs/HMs, legendary encounters and Adventure Guide.
- Added Japanese support to the Profile, Auto Sync and Live Sync interface, calculator, search, shiny hunt tracker and OBS overlay.
- Reviewed missing translations, trainer names from the original BW2 text tables and language switching. Existing gameplay data and progression keys are unchanged.

## ROM v1.0.10 compatibility

- Documented the new Wii cheat for 999 shards of each colour in Items and Move Tutors.
- Updated breeding guidance for newer-generation Pokémon, including Kingambit → Pawniard and Sneasler → Hisuian Sneasel.
- Compared the extracted species, moves, abilities, trainers, encounters, machines and facilities against v1.0.9; no decoded catalogue changes were found.
- Tested the existing read-only save reader and Adventure Guide with a v1.0.10 save. No save format or progression-key changes were needed for that sample.
- Native behaviour changes are described in the ROM release notes; the upcoming moveset update is not included.

## Rework — release candidate (V6)

### Player-facing improvements
- Shared FR/EN documentation, with stable local progression, read-only save import and Auto-Sync support on compatible browsers.
- Reduced startup data through section-level lazy loading and cached resources.
- ROM v1.0.9-backed Pokédex catalogue: 1,317 species/form entries, shared moves and abilities; battle-form overrides preserved.
- ROM-backed explicit movesets for 492 trainer teams and 119 facility teams; 79 Pokémon movesets corrected, including Albert's Klefki.
- ROM-backed wild encounter catalogue for all 161 documented areas; 3,390 encounter rows and 212/219 ROM tables associated.
- All 126 TMs/HMs associated; 420/439 items mapped to ROM IDs.
- Dedicated Move Tutors page: 60 shard moves and 12,181 compatibility entries.
- Responsive Pokédex and Move Tutors layouts.
- Corrected chain-hunting setup instructions and added a favicon.

### Development
- Externalized datasets, modular JavaScript/CSS and versioned data loading.
- Shared parsed Pokédex catalogue for multiple modules, fingerprinted static assets and ordered startup preloads.
- Improved ROM extractor, snapshot integrity, reproducible conversion and discrepancy audits.
- Translation workspaces for Italian and Spanish (15,502 review entries per language); IT/ES remain disabled.
- Removed obsolete duplicate data scripts and installers, preserving historical item references.
- Added release validation, asset version generator and contributor instructions.

### Pending data review
- Unmatched trainer variants and facility pools, direct ROM trainer locations.
- 5,049 additional TM flags, special Move Tutors and unresolved evolution conditions.
- Fishing slot probabilities, Hidden Grotto level bounds and unassociated wild tables.
- Italian and Spanish translation review and integration after the merge.

No save format or progression-key migration is required. Review on the original public URL after publishing; local test origins have separate browser storage.
