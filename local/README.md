# Kryptoflux — version locale (un seul fichier HTML)

Cette branche ne sert qu'à **fabriquer** la version locale de Kryptoflux : un fichier `Kryptoflux-local.html`
qui s'ouvre dans un navigateur (Chrome, Edge, Firefox) sans serveur ni installation.

- Le site Vercel reste la version de référence : toutes les évolutions se font sur la branche publiée.
- Cette branche n'est jamais fusionnée et n'est pas déployée par Vercel (voir `vercel.json`).
- Le code des pages n'est pas recopié ici : `build.sh` récupère la dernière version du site, applique
  `version-locale.patch`, puis assemble le fichier.

## Reconstruire après une mise à jour du site

```bash
bash local/build.sh
```

Le fichier produit est `local/out/Kryptoflux-local.html` (non versionné). Si `patch` échoue, une page modifiée
sur le site touche une ligne adaptée pour la version locale : mettre à jour `version-locale.patch`.

## Différences avec le site

| Site Vercel | Version locale |
|---|---|
| Requêtes faites par le serveur (IP de l'utilisateur masquée) | Requêtes faites depuis le poste (les sources voient son IP) |
| Journal des consultations signé par le serveur | Journal retiré de l'interface et du rapport PDF |
| Clés d'API dans les variables Vercel | Clés facultatives saisies dans Paramètres → « Clés d'API », gardées dans le navigateur |
| Mot de passe d'accès facultatif | Sans objet (fichier sur le poste) |
| Solana : nœud de la Solana Foundation | Solana : nœud public PublicNode (le premier refuse les navigateurs) |
| Mode hors ligne par service worker | Sans objet (tout est dans le fichier) |
| Lecture de texte sur photo : fichiers téléchargés une fois, jusqu'à 4 cœurs du téléphone | Fichiers embarqués ; un seul cœur (un fichier ouvert depuis le disque ne peut pas être isolé), environ deux fois plus lent |
| Listes des plateformes et étiquettes communautaires lues par le serveur sur la branche `donnees-plateformes` | Mêmes listes, lues depuis le poste (raw.githubusercontent.com) : seules de petites tranches rangées par empreinte sont téléchargées, l'adresse consultée n'est pas envoyée ; mises à jour chaque lundi sans reconstruire le fichier |

## Fonctionnement

- `entry.tsx` : affiche les pages du site avec un routeur local (`?p=/chemin`, le `#` garde son rôle).
- `api.ts` : exécute les routes `/api/…` du site dans le navigateur ; le code des pages est inchangé.
- `shims/` : remplacements de `next/link`, `next/navigation`, `next/dynamic`, etc.
- `ocr.ts`, `make-ocr.mjs` : lecture de texte embarquée dans le fichier (moteur ONNX Runtime Web, MIT ; modèles PP-OCRv5 de PaddleOCR, Apache-2.0 ; environ 31 Mo en base64), aucun téléchargement.
- `keys-card.tsx` : saisie des clés d'API facultatives.
