# Rework V5 — Pipeline de données ROM (socle de transition)

## Périmètre
Cette étape précède la refonte de l'extracteur V5.1. Elle installe un pipeline de
conversion, un instantané candidat issu des quatre exports anglais transmis
et un rapport d'audit. Aucun fichier dans `docs/` n'est modifié et le site
n'utilise pas encore les candidats. Les scripts de suivi, les clés de stockage,
les traductions et les fragments HTML de V4 restent en production.

## Installation
Extraire à la racine du dépôt sur `refactor/data-architecture`. Node.js est
nécessaire pour les outils de développement uniquement. Les joueurs n'ont
besoin ni de Node.js ni d'une ROM.

```powershell
node .\tools\validate-architecture.mjs
node .\tools\validate-rom-pipeline.mjs
```

Le validateur compare les empreintes des trois jeux de référence V4 avec
celles utilisées lors de l'audit. Si ces données ont changé, il faut générer
un nouvel instantané et contrôler les différences avant de migrer.

## Reproduire l'import
Le dossier d'entrée doit contenir exactement les quatre fichiers JSON requis
(les autres fichiers du dossier sont ignorés) :
- pokedex_and_moves.json
- trainers_unified.json
- wild_and_grottos.json
- location_items.json

`trainers_unified.js` est redondant et n'est jamais exécuté.
Exemple avec le répertoire `output` de ton extracteur :

```powershell
node .\tools\rom-pipeline.mjs build "C:\chemin\BB2_Export_Kit\output" ".\tools\rom-data-next"
node .\tools\rom-pipeline.mjs verify ".\tools\rom-data-next"
node .\tools\rom-pipeline.mjs compare ".\tools\rom-data" ".\tools\rom-data-next"
```

Le dossier de destination doit être nouveau. Les chemins de sortie dans
`docs/`, `.git` et les sources sont interdits. Rien n'est publié.
Le test approfondi peut être lancé avec les exports d'origine :
```powershell
node .\tools\validate-rom-pipeline.mjs "C:\chemin\BB2_Export_Kit\output"
```
Il vérifie la reproductibilité, les protections de sortie, les différences,
le rejet des ID dupliqués et la détection d'un fichier altéré.

## Instantané candidat
`tools/rom-data/manifest.json` liste les empreintes SHA-256 des fichiers
d'entrée et de sortie et les empreintes de trois fichiers de référence V4.
Ces empreintes ne sont PAS celles de la ROM. `report.json` contient les
compteurs, écarts et limites. Les fichiers de données et libellés sont
séparés lorsque possible ; les données historiques des objets et champs
bruts des dresseurs restent des candidats à réexaminer. Les fichiers ne
sont pas destinés au chargement navigateur.

### Correspondances
- Les clés Pokédex `speciesId-form` existantes restent intactes.
- `nationalId` est le numéro national de la documentation ; `personalId`
  est l'index de la fiche de statistiques ROM. Ils ne sont pas interchangeables.
- Pour les formes, `formStatsIdx + form - 1` est confronté aux statistiques
  et types FR/EN existants. Un résultat correspondant n'est pas une
  validation indépendante de toute la fiche.
- Les sets de talents, listes ordonnées de capacités apprises par niveau,
  et capacités par reproduction sont audités séparément.
- Les identifiants de capacités des dresseurs sont récupérés uniquement
  quand le libellé exact désigne un ID unique (ou un ID explicite valide).
- Les champs d'enrichissement des dresseurs sont séparés des champs bruts.
  Une liste de talents possibles n'indique pas le talent réellement utilisé.
- `tracking-reference.json` recense les clés présentes dans Explorer la
  zone, y compris les entrées optionnelles. Ce ne sont PAS les totaux du Profil.
  Aucune correspondance entre ID de dresseur et flags de sauvegarde n'est déduite.

## Résultats de l'audit initial
- 1 546 fiches internes ROM, pas 1 546 espèces nationales.
- 1 317 / 1 317 entrées documentées : stats et types identiques.
- 644 / 644 capacités documentées : type, catégorie, puissance, précision, PP identiques.
- 1 189 / 1 317 ensembles de talents identiques (128 écarts).
- 1 172 / 1 317 listes ordonnées de capacités par niveau identiques (145 écarts).
- 1 317 / 1 317 listes de capacités par reproduction identiques.
- 1 271 dresseurs et 3 727 Pokémon : 3 725 correspondent aux clés du Pokédex,
  2 restent sans correspondance (386/slot 1, 1261/slot 2, slots indexés à partir de zéro).
- 13 621 occurrences de capacités résolues en ID, 308 membres sans capacité exportée.
- 1 030 occurrences de champs Item #N récupérées en ID.
- 219 tables sauvages, 20 trouées, 1 268 en-têtes de zone.
  9 occurrences de rencontres avec forme sans correspondance dans le Pokédex.
- 439 entrées d'objets provenant du catalogue historique, non validées
  intégralement contre la ROM.

## V5.1 : refonte de l'extracteur
L'ancien `export_all.mjs` et `trainer_port.mjs` attendent notamment
`rom.personal` et des banques de noms absentes des sorties actuelles.
Les exports ne contiennent pas le talent effectivement sélectionné, les
statistiques de base des équipes (toutes à zéro), ni les lieux des dresseurs.
Les 128 écarts de talents et 145 de learnsets exigent une vérification
spécifique avant toute migration. La prochaine étape devra examiner le
décodage des formes et des données étendues, conserver les IDs bruts, et
tester sur une ROM anglaise réelle. Pas de valeur manquante inventée.

Les données extraites sont destinées au développement et ne contiennent
pas la ROM elle-même. La redistribution de l'extracteur de Low Priority
reste soumise à sa licence/autorisation.
