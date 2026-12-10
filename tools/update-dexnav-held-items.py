#!/usr/bin/env python3
"""Add the DexNav index without replacing local item sprites or other data."""
import hashlib
import json
from pathlib import Path
from wild_held_dexnav import build_nav_farm

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "docs"
def read(p): return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(b): return hashlib.sha256(b).hexdigest()
def main():
    path = DOC / "data/wild-held-items.json"
    manifest_path = DOC / "data/manifest.json"
    wild_path = DOC / "data/wild-game.json"
    raw = path.read_bytes()
    data = json.loads(raw)
    manifest = read(manifest_path)
    entry = manifest["data"]["wildHeldItems"]
    assert entry["path"] == "data/wild-held-items.json" and entry["sha256"] in (sha(raw), sha(raw.replace(b"\r\n", b"\n"))), "Catalogue hash mismatch"
    assert data["schema"] == 1
    assert data["source"]["wildSha256"] == sha(wild_path.read_bytes().replace(b"\r\n", b"\n")), "Encounter data mismatch"
    assert data["byKey"]["426-0"] == [0, 0, 541] and data["byKey"]["631-0"] == [0, 0, 273], "Unexpected ROM revision"
    assert not data["farm"].get("541", {}).get("426-0") and not data["farm"].get("273", {}).get("631-0"), "Install ROM Verified Fix first"
    data["navFarm"] = build_nav_farm(data["byKey"], read(wild_path))
    result = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    entry.update(sha256=sha(result), bytes=len(result))
    path.write_bytes(result)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"OK: {len(data['navFarm'])} DexNav item IDs; local sprites and classic sources preserved.")
if __name__ == "__main__":
    main()
