# BB2 Docs — iOS web app (PWA)

The public documentation remains the single source of truth. Android keeps its current APK release. iPhone/iPad users open the documentation in Safari and add it to their Home Screen; no IPA, Apple developer membership or personal signing is required.

## Local preview (Windows)
From a clean feature-branch checkout:
1. `node tools/prepare-web-mobile-preview.mjs` to refresh generated routes and fingerprints.
2. `git add -A` to include the generated files in the index.
3. `node tools/build-pwa-assets.mjs --preview` to generate the offline inventory from working-tree bytes (including Windows line endings).
4. `node tools/test-pwa-worker.mjs` for the isolated service-worker test.
5. `node tools/serve-local.mjs 8000`; open `http://127.0.0.1:8000/docs/?pwa=1` in a separate browser profile for testing. Select mobile emulation and download the offline pack. After the ready status, use DevTools Network Offline, reload, navigate, open uncached-before-download Pokémon and map pages, open the calculator, switch languages, import a test save and export a copy.
6. Restore network access and test an ordinary tab without the PWA query parameter. It should use the current online site and have no offline panel.

## Publish after validation
Stop the server, stage the intended changes, run `node tools/build-pwa-assets.mjs` (without --preview), then `git add pwa-assets.json` and `node tools/build-pwa-assets.mjs --check`. The production inventory is based on staged Git blobs, not Windows working-tree bytes. Do not commit the preview inventory. Commit and merge normally only after validation. Regenerate the production inventory whenever public web assets change, otherwise the offline package will be stale.

## On-device release gate
Test installation, first download and interrupted/resumed download on a physical iPhone/iPad, followed by airplane-mode cold launch, all five languages, map, Pokédex, calculator, progression, manual save import/export, storage repair and a subsequent offline update. Verify Android and desktop are unchanged. No device-level iOS compatibility has yet been certified. iOS storage can be separate from Safari and can be evicted; users should retain their saves and export backups. Browser-specific live synchronization is not promised on iOS. The installed PWA does not initialize GoatCounter, but the normal public website retains its existing analytics. Updates require connectivity and sufficient storage. Only public allowlisted files are cached; no ROM, personal save, or APK is in the offline pack.
