"""BB2 v1.0.9 DexNav held-item reverse index.
Land slots 0..35 and water slots 36..45 are searched by the DexNav
(ARM9 0x02213544); fishing slots are not included.
Only documented encounter rows are used; local scanner availability may vary.
"""
from collections import defaultdict

NAV_METHODS = frozenset(("grass", "darkGrass", "rustlingGrass", "surf", "ripplingSurf"))

def build_nav_farm(held, wild):
    farm = defaultdict(lambda: defaultdict(set))
    for zone in wild["routes"]:
        for method in zone["methods"]:
            if method["kind"] not in NAV_METHODS:
                continue
            for row in method["rows"]:
                key = row["key"]
                item = next((i for i in held.get(key, ()) if i), 0)
                if item:
                    farm[item][key].add(zone["index"])
    return {str(i): {k: sorted(v) for k, v in sorted(farm[i].items())} for i in sorted(farm)}
