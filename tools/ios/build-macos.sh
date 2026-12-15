#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
command -v xcodegen >/dev/null || { echo "Install XcodeGen: brew install xcodegen"; exit 1; }
xcodebuild -version
python3 prepare-assets.py
mkdir -p Assets.xcassets/AppIcon.appiconset
printf '%s\n' '{"info":{"author":"xcode","version":1}}' > Assets.xcassets/Contents.json
printf '%s\n' '{"images":[{"filename":"AppIcon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > Assets.xcassets/AppIcon.appiconset/Contents.json
sips -s format png -z 1024 1024 ../../android/icon.png --out Assets.xcassets/AppIcon.appiconset/AppIcon.png >/dev/null
xcodegen generate
xcodebuild -project BB2Docs.xcodeproj -scheme BB2Docs -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$PWD/build/derived" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
app="$PWD/build/derived/Build/Products/Release-iphoneos/BB2Docs.app"
test -f "$app/site/docs/index.html"
test -f "$app/BB2Docs"
lipo -verify_arch arm64 "$app/BB2Docs"
plutil -lint "$app/Info.plist"
mkdir -p build
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT
mkdir "$staging/Payload"
ditto "$app" "$staging/Payload/BB2Docs.app"
ipa="$PWD/build/BB2-Docs-iOS-Mobile-V1.0-UNSIGNED.ipa"
rm -f "$ipa"
ditto -c -k --keepParent "$staging/Payload" "$ipa"
unzip -tq "$ipa"
shasum -a 256 "$ipa"
echo "Unsigned IPA: $ipa (requires signing before installation)"
