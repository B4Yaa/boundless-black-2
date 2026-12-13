# Boundless Black 2 — migration v1.1.0, preview locale

Cette copie contient la migration des données disponibles et les adaptations de la documentation FR/EN/IT/ES, à partir du dépôt fourni et des extractions natives des phases précédentes. Aucun commit ni push. Ne pas publier avant validation.

## Essai local

Depuis le dossier extrait, exécuter `node tools/serve-local.mjs` puis ouvrir `http://127.0.0.1:8000/docs/`. Utiliser une copie de la sauvegarde v1.1.0. Le lecteur de sauvegarde reste en lecture seule. Les références existantes de progression sont conservées.

## Vérification

- `node tools/validate-data.mjs`, `node tools/validate-i18n.mjs`, `node tools/test-v110-integration.mjs` : réussis.
- Tests synthétiques de victoire Mashynn (flag 12468), import et Live-Sync, starter de Johto, état du cheat, récompense CT184 et absence de fausse victoire : réussis.
- 17 fiches Elsewhere hors complétion, faute de preuve d'accessibilité. Les objectifs existants ne sont pas renumérotés.
- Les coordonnées des nouvelles CT signalées comme candidates doivent encore être confirmées en jeu. La lecture de la plage de CT étendue doit être validée sur une sauvegarde réelle ; les anciens clients Live-Sync peuvent nécessiter une adaptation pour transmettre les CT étendues.
- Le navigateur automatisé a été bloqué par l'environnement. Aucun essai dans un émulateur ni sur une sauvegarde réelle v1.1.0 n'est certifié. Les validateurs historiques de snapshots v1.0.9 ne constituent pas une validation de release v1.1.0.
- Voir `tools/v110-migration-audit.json` pour les limites de projection des données natives.
