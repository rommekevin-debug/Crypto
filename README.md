# Données : listes officielles des plateformes et listes communautaires d'étiquettes

Branche produite automatiquement chaque lundi par `.github/workflows/platforms.yml`
(scripts `scripts/import-platforms.mts` et `scripts/import-community-labels.mts`).
Ne pas modifier à la main : elle est remplacée à chaque mise à jour.
Contenu :
- `manifest.json` et `t/*.bin` : listes officielles des plateformes (empreintes SHA-256 tronquées, aucune adresse en clair) ;
- `etiquettes.json` (sources, licences, dates) et `e/*.json` : listes communautaires (licences MIT et CC BY 4.0),
  rangées par empreinte d'adresse, aucune adresse en clair.
