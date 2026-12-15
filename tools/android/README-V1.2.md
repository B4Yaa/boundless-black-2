# BB2 Docs — Mobile V1.2 (versionCode 6, versionName 2.2)

Private Android release candidate. Same package `org.bb2.docs`, original ROM-title icon, certificate, minimum API 29, target API 36 and offline asset origin as Mobile V1.1. No permissions added. Native DEX is byte-identical to V1.1. No changes to the website or GitHub.

## Learnset UI changes

- Four existing learning methods (level-up, tutors including PWT/special tutors, egg moves, TMs/HMs) are separate accordions on mobile and are closed by default when opening a Pokémon entry. Each displays its actual number of moves. Empty groups are omitted, and inherited learnsets continue to link to their reference Pokémon.
- At widths up to 700 CSS px, one semantic table is reflowed into compact rows with move name, intact type, source (if relevant), category, power, accuracy and PP. Numbers are kept together. No duplicate data or duplicate rendering.
- Above 700 px, the original table format remains available. Mobile/tablet accordions follow the existing mobile breakpoint (max-width 899 px, or coarse pointer and max-width 1100 px); beyond it the sections automatically open with regular headings and tables. Moving between desktop and mobile breakpoints switches the defaults.
- Existing localization, theme variables and native summary keyboard/touch interactions are retained. The change is confined to the Android edition assets.

## Validation

`python test_learnsets.py` uses Chromium in an isolated harness with the actual Pokédex renderer, original ROM-backed gameplay catalogue, localized labels and tutor mapping. It verifies 15 real localized Pokémon detail entries (Bulbasaur, Charizard, Pikachu in all five languages), four methods per entry, counts and all displayed move characteristics, opening/closing, resizing, plus 70 layout checks (14 widths x 5 languages, with all four Bulbasaur groups expanded). No horizontal overflow detected in these checks. Screenshots are from the isolated harness; the top-level list is representative markup. `screens/learnsets-results.json` records results. This is not a full app or physical Android test. V1.1's retained `test_mobile.py` and screenshots describe the preceding navigation/map/theme tests, not newly executed V1.2 regression tests.

APK ZIP integrity, signature v2 and content digest, DEX checksum, manifest structure, resources alignment and matching release certificate verified. All unrelated packaged resources compared byte for byte with Mobile V1.1. Only the manifest version, two learnset UI files and HTML cache references changed (61 entries). No private save or ROM included. The official SDK and Android device/emulator remain unavailable here. Play Protect is not guaranteed to return the same result for a new APK.

## Official Android SDK build (Windows)

Install SDK Platform 36 and Build Tools 36.x in Android Studio and JDK 17+. Extract and run `powershell -NoProfile -File .\BUILD-WINDOWS.ps1`. The result is unsigned unless the existing release keystore is supplied with `-Keystore` (and optionally `-Alias`). Keep the signing key private. Verify with `apksigner verify --verbose --print-certs`. The Java source describes the corresponding native behavior; the test DEX is independently generated, not the output of the SDK build.

## Release gate

Install over Mobile V1.1 without uninstalling. Check Play Protect, persistence, the four collapsed learnset groups, tap expansion, long tutor/TM lists, light/dark theme, rotation and the mobile/tablet/desktop breakpoints. Verify no regressions in existing app functionality on Android. Test the official SDK build before public release.
