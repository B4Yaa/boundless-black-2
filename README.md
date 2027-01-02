# Boundless Black 2 — Documentation communautaire / Community guide

[**Ouvrir la documentation / Open the guide**](https://b4yaa.github.io/boundless-black-2/docs/) · [Crédits / Credits](https://b4yaa.github.io/boundless-black-2/credits/)

Guide communautaire de Boundless Black 2 (FR/EN/IT/ES/JA), maintenu par B4Ya, avec la contribution de Dowflamingow et l’assistance de ChatGPT. Documentation mise à jour pour la ROM v1.1.1. La base anglaise v1.0.9 est complétée par les migrations successives. Les changements de la v1.1.1 ont été comparés aux données anglaises de la v1.1.0. Le compagnon Windows reconnaît un nouveau profil mémoire testé sur un chargement ARM9 reconstitué et des données synthétiques. La validation en jeu reste à faire.

## Features

- Pokédex: 1,025 species and 292 alternate forms, stats, abilities, evolutions, learnsets and capture locations.
- 161 exploration areas, wild encounters, trainers, battle facilities, items, TMs/HMs, legendary encounters and secrets.
- 69 Move Tutor moves: 60 ROM-backed shard moves with costs and 9 special moves with locations and compatibility from Low Priority’s guide.
- Explore Area, interactive map, player profile and read-only `.sav` / `.dsv` import.
- Automatic trainer/item detection for supported objectives, local progression, shiny hunt counter and history.
- FR/EN/IT/ES/JA interface with shared progression.
- Experimental Adventure Guide and automatic Mega/Gigantamax form tracking from owned stones.
- Damage calculator with Gen 5 AI support and read-only party/PC import.

Save data is read locally in the browser; it is not uploaded or modified. Auto-Sync requires a compatible browser supporting the File System Access API and user permission. Manual import remains available.

## Local development

Requires Node.js (no npm installation). From the repository root:

```powershell
node .\tools\serve-local.mjs
```

Open <http://127.0.0.1:8000/docs/>. Stop the server with Ctrl+C. A different port is supported, but browser storage and file permissions are origin-specific. The public GitHub Pages URL must remain unchanged to retain existing players' browser storage.

Run the full release checks:

```powershell
node .\tools\validate-release-v6.mjs
```

After editing a static JavaScript/CSS file, refresh the fingerprints and preload list:

```powershell
node .\tools\update-assets-v6.mjs --write
```

Data file changes require regenerating their manifest hashes and checking all dependent catalogues; do not bypass the regression checks to publish unreviewed changes.

## Project structure

| Path | Purpose |
| --- | --- |
| `docs/index.html` | Application shell and ordered startup |
| `docs/data/` | Shared gameplay data, manifest and historical comparison data |
| `docs/fragments/` | Existing presentation templates with stable IDs |
| `docs/i18n/` | Language registry, dictionaries and legacy translations |
| `docs/js/`, `docs/css/` | Feature modules and styles |
| `docs/profile.js`, `docs/profile-save-reader.js`, `docs/explore-zones.js`, `docs/item-auto.js` | Save import and progression; preserve their keys and rules |
| `docs/img/` | Original and community sprite assets |
| `tools/` | ROM export conversion, audits, validation and translation workspaces |

See [REWORK-V6](tools/REWORK-V6.md) for the release workflow and outstanding data verification, and [REWORK-V5.6](tools/REWORK-V5.6.md) for translation contribution instructions. [CHANGELOG](CHANGELOG.md) summarizes the rework.

## Sources and credits

Original documentation: [magickappy and contributors](https://magickappy.github.io/boundless-black-2/docs/). Original credits are preserved on the credits page.

French and Spanish translation and adaptation: B4Ya, with assistance from ChatGPT.

Italian translation and integration: Low Priority.

Japanese translation and adaptation: [めたもん](https://github.com/metamongame-wq) (metamon, X: [@976wp](https://x.com/976wp)), with additional integration and review by B4Ya.

Documentation contributors: B4Ya, Dowflamingow and Low Priority.

Low Priority contributed ROM extraction research, catalogue comparisons and Italian translation reference data. Italian translation candidates must be reviewed before publication.

This is an unofficial, free, non-commercial fan project, not affiliated with Nintendo, Creatures or Game Freak. No ROM is distributed here. Pokémon and all original assets belong to their respective rights holders. Publication remains subject to necessary permissions; no new license is granted over original content.
