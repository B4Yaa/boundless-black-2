"""Reuse the current Android mobile presentation without shipping private files."""
from pathlib import Path
import re, subprocess, sys
root = Path(__file__).resolve().parent
repo = root.parent.parent
out = root / "assets"
subprocess.run([sys.executable, str(repo / "tools/android/prepare-assets.py"), "--repo", str(repo), "--output", str(out)], check=True)
site = out / "site"
# Block external resource requests even if the native navigation delegate is bypassed.
# bb2: is the application-local WKWebView origin, not a network protocol.
csp = """<meta http-equiv="Content-Security-Policy" content="default-src bb2: data: blob:; script-src bb2: 'unsafe-inline' 'unsafe-eval' blob:; style-src bb2: 'unsafe-inline'; img-src bb2: data: blob:; font-src bb2: data:; connect-src bb2: data: blob:; worker-src bb2: blob:; media-src bb2: data: blob:; frame-src bb2: blob: data:; object-src 'none'; form-action 'none'">"""
for f in site.rglob("*.html"):
    html = f.read_text(encoding="utf-8")
    html = re.sub(r"(<head\b[^>]*>)", lambda m: m.group(1) + csp, html, count=1, flags=re.I)
    f.write_text(html, encoding="utf-8")
# The Android script uses a synchronous Java bridge. On iOS export through Files.
(site / "__android-download.js").write_text((root / "ios-export.js").read_text(encoding="utf-8"), encoding="utf-8")
# Verify the package excludes private ROM/save files and the web analytics script is disabled.
for f in site.rglob("*"):
    if f.is_file() and f.suffix.lower() in {".sav", ".dsv", ".srm", ".nds", ".apk", ".ipa", ".p12", ".mobileprovision"}:
        raise SystemExit(f"Unexpected private or binary input: {f.relative_to(site)}")
assert "no analytics or network requests" in (site / "docs/js/stats.js").read_text(encoding="utf-8")
print("iOS offline assets ready.")
