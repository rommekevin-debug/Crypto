#!/usr/bin/env bash
# Construit Kryptoflux-local.html (version locale, un seul fichier) à partir du code du site Vercel.
# Usage : bash local/build.sh [branche_source]   (par défaut : la branche publiée sur Vercel)
set -euo pipefail

SOURCE_BRANCH="${1:-claude/crypto-tracker-opensource-k9lme5}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "1/6 Récupération du code du site (branche $SOURCE_BRANCH)"
git -C "$REPO" fetch --depth 1 origin "$SOURCE_BRANCH"
git -C "$REPO" archive FETCH_HEAD | tar -x -C "$WORK"
mkdir -p "$WORK/local"
(cd "$REPO/local" && tar -c --exclude=node_modules --exclude=out .) | tar -x -C "$WORK/local"

cd "$WORK"
echo "2/6 Installation des dépendances"
npm ci --no-audit --no-fund --loglevel=error
(cd local && npm ci --no-audit --no-fund --loglevel=error)

echo "3/6 Adaptations de la version locale (journal retiré, textes, clés d'API, lecture de texte embarquée)"
patch -p1 --no-backup-if-mismatch < local/version-locale.patch

echo "4/6 Feuille de style"
mkdir -p local/out
local/node_modules/.bin/tailwindcss -i src/app/globals.css -o local/out/app.css --minify

echo "5/6 Lecture de texte embarquée"
node scripts/copy-ocr.mjs
node local/make-ocr.mjs

echo "6/6 Assemblage du fichier unique"
node local/build.mjs
mkdir -p "$REPO/local/out"
cp local/out/Kryptoflux-local.html "$REPO/local/out/Kryptoflux-local.html"
echo "Terminé : local/out/Kryptoflux-local.html"
