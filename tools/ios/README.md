# BB2 Docs for iOS — V1.0 candidate

Native Swift / WKWebView wrapper around the same five-language offline mobile documentation as Android. iPhone and iPad, target iOS 16+. No ROM or personal saves bundled. The network blocker and CSP are intentionally fail-closed; iOS does not have Android's equivalent INTERNET manifest permission. Native Files export uses a temporary copy; the original save is not modified. App data uses WKWebView's persistent local storage.

## Build
On macOS with Xcode, Python 3 and XcodeGen (`brew install xcodegen`), from the repository root run `bash tools/ios/build-macos.sh`. This prepares the same Android mobile overlay using the current source, failing if the existing patch no longer applies. It builds an arm64 device app and packages an **unsigned** IPA. This is not directly installable and must be signed by the device owner or exported through an authorized distribution method. No Apple signing credentials are requested or stored. Do not upload certificates or passwords to the repository.

For a signed development/TestFlight/App Store build, open the generated `tools/ios/BB2Docs.xcodeproj` on macOS, configure the appropriate Apple team and bundle ID and archive with Xcode. TestFlight / App Store distribution requires Apple Developer Program membership and applicable review. The project is unofficial; ensure permission to use included assets before store submission.

## Release gate — not yet device validated
- Compile successfully using Xcode; verify the IPA archive and arm64 executable.
- Sign and install on iPhone and iPad. Launch in airplane mode, visit all sections, and switch between all five languages. Ensure directory routes, JSON fetch, fonts, sprites, and game data work through WKWebView.
- Verify navigation, search, map pinch/pan, safe areas, orientation, dark/light theme, collapsed learnsets, progression after killing/relaunching, and import of SAV/DSV/SRM through Files.
- Test save/PC export through Files, cancellation, reimport and persistence after an update. Check that external HTTP(S) and analytics are blocked. Test Safari/WebKit-specific compatibility; Android tests are not proof of iOS compatibility.
- Do not enable the download button until there is an actual verified IPA and documented signing instructions. For an unsigned distribution, name the asset BB2-Docs-iOS-Mobile-V1.0-UNSIGNED.ipa, tag ios-v1.0, record actual size and SHA-256 in android/ios-release.json, and set status to available only after device validation.
