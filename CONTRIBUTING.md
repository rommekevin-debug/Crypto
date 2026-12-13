# Contribuer à Kryptoflux

Merci de votre intérêt. Ce document explique comment installer le projet, comment le code est organisé et quelles règles toute modification doit respecter.

## Installer et lancer

Prérequis : Node.js 22 et npm.

```bash
npm ci
cp .env.example .env.local   # puis renseigner au moins APP_SECRET
npm run dev                  # http://localhost:3000
```

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | site en local, rechargé à chaque modification |
| `npm test` | tests unitaires (Vitest), sur des réponses d'API enregistrées dans `tests/fixtures/` |
| `npm run typecheck` | vérification des types (TypeScript strict) |
| `npm run lint` | règles de code (ESLint) |
| `npm run format` | remise en forme automatique (Prettier) ; `npm run format:check` vérifie sans modifier |
| `npm run build` | compilation de production (`APP_SECRET` doit être défini) |
| `npm run verify:live` | contrôle sur les vraies API publiques (facultatif, demande un accès à internet) |

Les tests GitHub (`.github/workflows/ci.yml`) lancent, à chaque envoi : types, règles de code, formatage, tests et compilation. Une modification n'est acceptée que si tout passe.

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/app/` | pages (routeur App de Next.js) et routes serveur `src/app/api/` |
| `src/components/` | composants d'interface, rangés par écran (`adresse`, `graph`, `dossiers`, `cours`…) ; `ui/` pour les éléments communs |
| `src/lib/providers/` | une source de données par dossier (Bitcoin, Ethereum, Tron, Solana…), derrière l'interface commune `ChainProvider` |
| `src/lib/chains/` | reconnaissance des réseaux et des adresses, lecture d'adresses dans un texte |
| `src/lib/service/` | logique des routes serveur (consultation, cache, réponses) |
| `src/lib/local/` | dossiers enregistrés dans l'appareil (IndexedDB) |
| `src/lib/labels/`, `src/lib/platforms/` | étiquettes publiques et listes officielles des plateformes |
| `src/lib/trace/`, `src/lib/graph/` | suivi automatique des fonds et graphe des flux |
| `src/lib/export/`, `src/lib/pdf/`, `src/lib/procedure/` | rapport PDF, tableau CSV, trames de PV (.odt) |
| `src/lib/help/` | contenu du cours et du lexique |
| `src/lib/ocr/` | lecture du texte d'une photo, dans le téléphone |
| `scripts/` | import des étiquettes et des listes, copie des fichiers de lecture de texte |
| `tests/` | tests unitaires et réponses d'API enregistrées |

## Règles à respecter

Ces règles font partie du cahier des charges. Une modification qui en enfreint une sera refusée.

1. **Aucune requête vers une blockchain ne part du navigateur** : tout passe par les routes serveur `src/app/api/`.
2. **Aucun outil d'analytics, aucun script tiers, aucune police externe.** La politique de sécurité du site (CSP, dans `next.config.ts`) interdit toute connexion vers un autre domaine.
3. **Aucune clé d'API côté navigateur.** Les variables d'environnement sont lues côté serveur et documentées dans `.env.example`.
4. **Toutes les entrées sont validées avec zod**, côté serveur.
5. **Aucune adresse consultée dans une URL envoyée au serveur ni dans un journal** : fragment `#` côté pages, corps de requête POST côté API.
6. **Licences** :
   - code : MIT, Apache-2.0 ou BSD uniquement (pas de GPL, pas de code sans licence) ;
   - données : CC0, CC BY ou domaine public.

   Toute nouvelle dépendance ou source est ajoutée à la section « Licences » du `README.md`.
7. **Textes et messages d'erreur en français**, compréhensibles par un enquêteur débutant.
8. **Tests** : toute nouvelle source de données arrive avec une réponse enregistrée dans `tests/fixtures/` et des tests qui la lisent ; aucun test n'appelle internet.

## Proposer une modification

1. Créez une branche à partir de la branche publiée.
2. Faites des commits courts, avec un message en français qui dit ce qui change pour l'utilisateur.
3. Vérifiez localement : `npm run typecheck && npm run lint && npm run format:check && npm test`.
4. Ouvrez une demande de fusion (pull request) qui décrit le changement et la façon de le vérifier.

Pour signaler une faille de sécurité, ne créez pas de ticket public : voir [SECURITY.md](SECURITY.md).
