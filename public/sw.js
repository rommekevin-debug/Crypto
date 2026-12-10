/*
 * Kryptoflux — service worker (mode hors ligne).
 * - Pages : réseau d'abord ; copie gardée sur l'appareil pour s'afficher sans réseau.
 * - Fichiers de l'application (_next/static) : copie locale d'abord (fichiers immuables).
 * - Requêtes vers les API (POST) et données des blockchains : jamais mises en cache ici, jamais modifiées.
 * Aucune ressource tierce : seules les requêtes vers le site lui-même sont traitées.
 */
const VERSION = "v1";
const PAGES = `kf-pages-${VERSION}`;
const STATIC = `kf-static-${VERSION}`;
// Fichiers de lecture de texte (≈ 26 Mo) : gardés à part, ni limités en nombre ni effacés à la déconnexion
// (aucune donnée d'enquête dedans). Nom à changer quand le moteur ou les modèles changent.
const OCR = "kf-ocr-ppocrv5-1";
const KEEP = [PAGES, STATIC, OCR];
const SHELL = ["/", "/adresse", "/transaction", "/dossiers", "/graphe", "/surveillance", "/procedure", "/requisition", "/cours", "/aide"];
const MAX_STATIC = 400;

const OFFLINE_HTML = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors ligne — Kryptoflux</title>
<style>body{font-family:system-ui,sans-serif;margin:0;padding:2rem 1.25rem;background:#15171b;color:#f3f2ee;color-scheme:dark}main{max-width:28rem;margin:auto}h1{font-size:1.5rem}p{line-height:1.5}a{color:#8eaaff;font-weight:600}</style></head>
<body><main><h1>Pas de connexion réseau</h1><p>Cette page n'a pas encore été ouverte sur ce téléphone : elle n'est pas disponible hors ligne.</p>
<p>Les pages déjà visitées et les fiches déjà consultées restent lisibles. Réessayez dès le retour du réseau.</p><p><a href="/">Revenir à l'accueil</a></p></main></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      // Préchargement des pages principales ; un échec (session expirée, réseau) n'empêche pas l'installation.
      await Promise.all(
        SHELL.map(async (path) => {
          try {
            const res = await fetch(path, { credentials: "same-origin", redirect: "manual" });
            if (res.ok && res.type === "basic") await cache.put(path, res);
          } catch {
            /* ignoré */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!KEEP.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function pageNetworkFirst(request) {
  const url = new URL(request.url);
  const key = url.pathname; // sans « ? » ni « # » : le fragment (adresse) ne quitte jamais le téléphone
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic" && !res.redirected && key !== "/connexion") {
      const copy = res.clone();
      caches.open(PAGES).then((c) => c.put(key, copy));
    }
    return res;
  } catch {
    const cache = await caches.open(PAGES);
    return (await cache.match(key)) || new Response(OFFLINE_HTML, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
  }
}

async function staticCacheFirst(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") {
    await cache.put(request, res.clone());
    trim(STATIC, MAX_STATIC);
  }
  return res;
}

async function ocrCacheFirst(request) {
  const cache = await caches.open(OCR);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") await cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  const net = fetch(request)
    .then((res) => {
      if (res.ok && res.type === "basic") cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || net;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // API (POST) : jamais interceptées
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(pageNetworkFirst(request));
    return;
  }
  // Données de navigation interne (RSC) : réseau seul ; hors ligne, Next.js recharge la page, servie par le cache.
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return;
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(staticCacheFirst(request));
    return;
  }
  if (url.pathname.startsWith("/ocr/")) {
    event.respondWith(ocrCacheFirst(request));
    return;
  }
  if (/\.(png|svg|ico|webmanifest|js|json)$/.test(url.pathname)) event.respondWith(staleWhileRevalidate(request));
});

// Déconnexion : la page demande l'effacement des copies locales.
self.addEventListener("message", (event) => {
  if (event.data === "kf-clear") event.waitUntil(Promise.all([PAGES, STATIC].map((k) => caches.delete(k))));
});
