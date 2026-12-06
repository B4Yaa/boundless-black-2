# Rework V6 — release candidate

## Scope and input

Built from the complete V5.6 repository archive supplied after validation, not from a reconstructed series of patches. This is a stabilization release. FR and EN remain the only active languages. No game ROM, save file or extractor binary is included.

## Install on the existing refactor branch

1. Confirm GitHub Desktop is on `refactor/data-architecture` with no uncommitted changes.
2. Extract the V6 patch into the existing repository root and accept replacement.
3. Preview the obsolete files and then remove them:
   ```powershell
   node .\tools\cleanup-v6.mjs
   node .\tools\cleanup-v6.mjs --apply
   ```
   The script checks the hashes of all files before removing any; it also checks the two legacy data scripts against their JSON equivalents and the relocated item reference. It never removes extra files in the old installer directory. If any file differs, stop and review the local changes; do not force removal.
4. Run `node .\tools\validate-release-v6.mjs`.
5. Start `node .\tools\serve-local.mjs` (or use the already running BB2 server), open `http://127.0.0.1:8000/docs/`, and Ctrl+F5.
6. Test FR/EN, existing local progress, save import and Auto-Sync, the map, Explore Area, Shiny Hunt, all 13 guide tabs, and mobile layouts.
7. Only after user validation, commit and push on the refactor branch. Open a PR from `refactor/data-architecture` into `main`; review the full diff and any main-branch changes or conflicts. Merge only after approval. Keep the existing public URL and branch history. Verify GitHub Pages deployment and perform a final smoke test on the public URL; do not clear browser site data.

## Changes

- Favicon on the home, guide and credits pages (an existing Pikachu sprite).
- Content-hashed script/style URLs; `tools/update-assets-v6.mjs --write` rebuilds these references after a code change. The 16 startup scripts are preloaded with the same URLs as their executable tags; execution order is unchanged.
- The loader shares its localized Pokédex object with multiple read-only consumers; the legacy DOM JSON is retained for compatibility. The save reader, profile, exploration and automatic-item code are unchanged.
- Reject invalid Pokédex deep-link keys before a CSS query or filter reset.
- Local development server reports a busy port with actionable instructions.
- Remove redundant console diagnostics, localize the mobile guide selector's accessible label and correct obsolete FR/EN chain-hunt instructions. The user-requested `· suivi combiné` suffix was already absent from the V5.6 rendered count. It remains in the historical translation dictionary solely to preserve reference tooling.
- Regenerate both disabled-language workspace references and the Italian UI candidate for the corrected guide. No translation is approved or enabled.
- Add an updated README, global English changelog, contributor notes and release validation.

## Safe cleanup

Eight old files: two redundant data scripts (`docs/bb2-en-data.js`, `docs/explore-zones-data.js`), one partial item reference (`docs/items-data.json`, moved byte-for-byte to `tools/legacy-reference/items-data.json`), four files in the superseded `BB2-Shiny-Hunt-V2` installer, and the old badge installer. The latter must not overwrite the current manually validated badge assets. `SOURCES-BADGES.txt` and all actual images remain.

Historical `docs/data/pokedex.json`, `docs/i18n/en.json`, `docs/i18n/en-core.json`, all original fragments, and development snapshots are intentionally retained. They are required by the existing build/validation tools or by partially migrated sections. Moving them indiscriminately would break reproducibility.

The cleanup removes 4,388,730 bytes of old files and adds back the 346,965-byte item reference, a net reduction of 4,041,765 bytes before other V6 additions. This is repository maintenance, not a reduction in the actual initial network transfer.

## Release test results

- All existing architecture, data, i18n, ROM pipeline, V5.2–V5.5 catalogue and V5.6 translation validators pass.
- `validate-release-v6.mjs`: 32 critical V5.6 gameplay/tracking/reference files unchanged (normalized SHA-256); 15,212 local static asset references, 3,145 unique referenced files, zero missing; all 1,270 shiny sprites listed by the profile are present. 47 catalogue entries lack dedicated shiny sprites, as before; existing fallback retained.
- Real local HTTP server: guide, credits, manifest and favicon return 200. Busy port exits with a clear message.
- Chromium isolated page with simulated HTTP/data/script loading: FR and EN initialization, 13 tabs, Pokédex rows and links, wild and trainer catalogues, Albert's corrected moveset and difficulty modifiers, tutor filter/search and links, item deep link, lazy loading and retry, Shiny Hunt opening, actual save import. No page exceptions in the completed run. The search reset was tested through the actual input event after a Playwright second-fill timeout.
- Real stylesheet layout checks in Chromium at 1,680, 1,024 and 390 CSS pixels in both languages: Move Tutor columns 4/3/1; Pokédex independent columns and 16 px gap; no tutor-container horizontal overflow.
- Storage migration test: boot V5.6, import the reference save, manually mark one additional trainer, start a Pikachu shiny hunt with 2 encounters; capture the storage entries and seed fresh V6 FR and EN pages. Both preserve the same run summary (60 species, 303 trainers including the manual check, 224 items, 10 badges, 608/2,948 total, 20.62415%), the manual check and the hunt count. The normal unmodified reference save gives 302 trainers and 607/2,948 (20.59023%).
- No actual live browser file permission or gamepad test: the environment blocks Chromium HTTP navigation, so browser tests use simulated resources and storage, not a live GitHub Pages session. The user must verify Auto-Sync, real language switching/reload, sprites, map and physical inputs before merge.

## Performance measurements

| Metric | V5.6 | V6 |
| --- | ---: | ---: |
| Full legacy-shaped Dex JSON parses at startup, instrumented FR | 9 | 3 |
| Initial raw data resources, FR (14 requests) | 4,082,995 B | 4,083,048 B |
| Initial raw data resources, EN (16 requests) | 5,023,394 B | 5,023,457 B |
| Main guide HTML | 13,071 B | 14,599 B |

The extra HTML contains the fingerprinted URLs and preload hints. The slightly larger UI dictionary carries the corrected guide. The number of initial data requests and their total size are essentially unchanged. Preloads target serial script-download latency; sharing the Dex catalogue removes six redundant parses in the observed startup. These are structural measurements, not claimed end-to-end speedups; actual browser/network timings depend on cache, compression, device and deployment.

## Development and future updates

The extractor remains independent of the web repository; use the validated V5.1.2 tool on the English ROM. Keep each extraction immutable with its ROM SHA-256 and manifest. Run the V5 ROM pipeline into a new output directory, compare snapshots, and review the reports before regenerating affected catalogues. See REWORK-V5.1.2 through REWORK-V5.5 for exact commands. Never overwrite `docs/` automatically with unreviewed raw exports. Existing validators intentionally pin release-reference data; a reviewed ROM update will require updating relevant mapping/audit baselines and tests.

After merging the rework, use `tools/translations-v56/it` and `tools/translations-v56/es`. Edit translation/status only and preserve the source text, targets and placeholders. See REWORK-V5.6. `validate-translations-v56.mjs` and `validate-release-v6.mjs` are release-snapshot validators; replace or update the snapshot expectations once a reviewed language is added. Do not approve translations by bulk marking all candidates. FR/EN stay active until a separate reviewed change.

## Outstanding data limitations

- 116 associated trainer/facility Pokémon retained their historical movesets because derivation or correspondence was not sufficiently certain; other ambiguous teams, starter variants and random facility pools are not fully migrated.
- Direct trainer locations from ROM scripts, one empty trainer ability slot and two unknown internal ability IDs remain unresolved. The existing progression rules are unaffected. Ten White Treehollow bosses still require manual tracking.
- 128 inherited battle-form ability differences retain the historical form-specific values. 5,049 additional TM flags remain pending in-game confirmation. Special tutor conditions and some evolution methods are not fully decoded.
- Fishing probabilities, Hidden Grotto max-level semantics, seven unmatched wild tables and two unmatched grotto candidates remain pending.
- 19 item IDs remain unresolved; current acquisition descriptions and item tracking are preserved.
- Italian and Spanish remain disabled; complete human translation review and actual integration remain separate work.
