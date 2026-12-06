# Post-V6 fix 1

Apply to the merged, validated V6 main branch. Extract over the repository root and run `node tools/validate-release-v6.mjs`.

- Adds nine special Move Tutors separately from the V5.5 ROM-backed shard catalogue. The move IDs and numeric attributes agree with the ROM v1.0.9 catalogue. Special locations and 333 explicit Pokémon/form associations are from Low Priority's `boundless-black-2-Data-main/data/en/tutors.json`; the source hash is recorded in `docs/data/special-tutors.json`. Special tutor eligibility/access conditions are not yet independently verified from scripts. No fake shard cost is assigned.
- Moves Egg Moves to the left-hand Pokédex column after Move Tutors. TM/HM tables remain on the right.
- Zone legendary objectives now use the same exact-form ownership test as their “Already obtained” marker. Shared legendary keys remain shared, manual checkboxes are not rewritten, and species-only observations do not imply an exact alternate form.
- All existing ROM extraction/gameplay/tracking reference baselines remain pinned, except the three explicitly reviewed files in `post-v6-fix-baseline.json`. The historic V5.5 shard catalogue is unchanged.
- Translation workspaces are rebased, preserving all unchanged source rows and their review statuses. Italian and Spanish remain disabled.

Pending: Elder Li / Ancien Jehan has ROM trainer ID 1081, matching the existing Johto victory mapping. No arbitrary victory rule was added; a save after defeating him (and preferably one before) is required to resolve the actual flag. The earlier reference saves do not have a recorded victory for that ID in either bank.

The user must validate the patch locally, including real Auto-Sync and mobile layout, before committing and publishing. Do not clear browser storage.
