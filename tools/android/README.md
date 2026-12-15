# BB2 Docs — Mobile V1.4 (versionCode 8, versionName 2.4)

Android Mobile V1.4, candidate release. V1.3 was validated on a physical Android device. Same package, certificate, minimum API 29, target API 36, permissions, native DEX and asset origin as Mobile V1.2. The public website is not restyled by this Android-specific overlay.

## V1.4: single navigation menu

Removed the two duplicate header menu triggers and the redundant active-section title row. Retained the global search and bottom More menu; original content headings remain. All 176 isolated layout checks across 11 widths and 16 sections passed again, with no overflow or JS errors; menu access in five languages, map gestures and filters passed. The APK uses the same native DEX and signing certificate as V1.3. Physical Android validation of V1.4 remains pending.

## Navigation and rendering (V1.3)

- A tap in the bottom navigation or section menu immediately sets a visible pending state. The original handler runs after the first rendering opportunity; a second animation-frame callback starts the work and a fallback covers throttled frames. The original active section remains authoritative. Later requests cancel an earlier pending request. Re-selecting the active tab is a no-op (unless a sheet must be closed).
- Viewport dimensions are only written to CSS custom properties when they actually change.
- Mobile Pokédex grid rows outside the viewport use `content-visibility:auto` with an estimated intrinsic block size. The DOM and all game data remain present, and hidden filters, focused rows and expanded details keep their original semantics. Actual row size is used when rendered. No changes to game logic or save reader.
- Cache references updated on all relevant HTML pages; native code unchanged.

## Tests performed

`python test_navigation_perf.py`: isolated Chromium harness, real 1,317 source catalogue rows, placeholder images and simulated navigation callbacks (not the full runtime). Immediate pending state and first frame before a simulated 250 ms task, single activation, same-tab no-op, last request wins, pending cancellation, hidden filtering, checkbox and overflow checks pass. Four alternating trials per mode with 4x CPU throttling: median forced layout 2399.5 ms without the containment rule versus 245.55 ms with it. Median elapsed to the second frame 2699.35 ms versus 542.4 ms. This is a layout microbenchmark, not physical Android or total loading latency. Actual first-row height after rendering is identical in both modes. Raw results in `screens/navigation-performance.json`.

`python test_mobile.py`: 176 checks across 11 widths and 16 representative sections pass on sequential retry; map pinch, pan, reset, marker preview, filter sheet, theme and navigation checks pass. One concurrent run failed to deliver a simulated reset-button click; the sequential retry passed. These are isolated component fixtures. Full runtime navigation in Chromium was blocked by the environment's administrative policy; the native Android device and official SDK are not available here. Previous learnset tests and screenshots remain documented in `README-V1.2.md`.

APK ZIP integrity, signature v2 and content digest independently verified; DEX byte-identical to V1.2, manifest updated, 61 changed archive entries (manifest, mobile JS/CSS and HTML cache references only). All unrelated packaged resources byte-identical to V1.2. No private save or ROM included. No signing key included.

## Release gate

Install over Mobile V1.2 without uninstalling. Compare the first Pokédex visit and repeated Wild/Pokédex/Map/Profile switches, then scroll through the Pokédex, filter, open details and check that restored scroll positions remain natural. Verify that Play Protect and the other native functions behave as before. Exact device-level latency and any remaining Android touch issues are not certified. Use `BUILD-WINDOWS.ps1` with the official SDK and existing private release keystore for a reproducible official build; see `README-V1.2.md` for prior test details.

## Build and release

From the repository root, run `python tools/android/prepare-assets.py`. It copies the public documentation and applies the contextual mobile patch in a temporary directory, then writes generated assets under `tools/android/assets/site`. No web UI files are changed by preparation. If the shared source changes incompatibly, patch application fails rather than silently reverting game logic. The V1.4 assets are derived from base `bb4c541` with the Android-only overlay.

For the official SDK build, use `powershell -NoProfile -ExecutionPolicy Bypass -File tools/android/BUILD-WINDOWS.ps1` with JDK 17+ and Android SDK Platform 36 / Build Tools 36. To sign, supply `-Keystore <private path> -Alias <alias>` with the existing release certificate. Never commit the release signing key. The validated V1.3 APK was assembled with the earlier build method, not the SDK official build; the official build has not yet been executed.

Run isolated browser regression harnesses after preparing assets (`pip install playwright beautifulsoup4`, then install Chromium or set `BB2_CHROMIUM`). The JSON reports are in `reports/`.

For a new Android release, increment the native versionCode/versionName, update the build script, update `android/release.json` with the actual asset name, tag, hash and size, and upload the signed APK to a separate `android-v*` GitHub Release. Keep previous release assets for historical download counts. Do not use the global latest release URL (Windows and Android releases may coexist).

`python tools/android/download-stats.py` reads public release asset counts. GoatCounter events `mobile/android/install-button` and `mobile/android/download-apk` measure website clicks. These are downloads/clicks, not confirmed or unique installations. The app has no network permission and no analytics.
