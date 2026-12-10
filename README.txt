BB2 - Amulet Coin & compact trainer filters

Extract at repository root, run:
  node tools/install-amulet-coin-ui.mjs

The installer downloads the original Amulet Coin inventory sprite from PokeAPI/sprites
into docs/img/items-rom/amulet-coin.png, updates only targeted code and four UI dictionaries,
refreshes language/asset hashes, and runs i18n and DexNav tests. Internet access is needed
for the first sprite download. No new zone or completion objective is added.

ROM evidence (BB2 FR v1.0.9 event export):
- Volucite, zone 49, script container 98, entry 4, offset 140: item 223, quantity 1,
  standard gift call 2800. Story text bank 58 confirms the money-doubling gift.
- Doublonville, zone 1197, script container 1677, entry 4, offset 547: item 223,
  quantity 1, standard call 7400. Entity 810, NPC 1, coordinates x35/z7;
  connected to zone 1196 (Radio Tower director's room).
The exact in-game access has not been tested on BB2.

Validation: install and reinstall tested on repository snapshot with a temporary PNG
fixture (not included). Four-language isolated Chromium DOM tests passed for item
card/counts/duplicate protection and inline filter notice/reset. Full site navigation
was blocked by environment policy. Actual sprite download must occur on user's PC.
