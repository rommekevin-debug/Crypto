import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Aucune ressource tierce : scripts, styles, polices, images et connexions limités au site lui-même.
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' : moteur de lecture de texte (WebAssembly) servi par le site lui-même.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  // Service worker du mode hors ligne, servi par le site lui-même.
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          // Les liens vers les explorateurs publics ne transmettent pas l'adresse de la page d'origine.
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          // Isolation de la page : rien d'extérieur ne peut s'y charger ni la piloter, et la lecture de texte
          // peut utiliser plusieurs cœurs du téléphone (mémoire partagée entre les fils d'exécution).
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
      {
        // Moteur de lecture de texte chargé comme module : le navigateur exige un type JavaScript.
        source: "/ocr/:file*.mjs",
        headers: [{ key: "Content-Type", value: "text/javascript; charset=utf-8" }],
      },
      {
        // Le service worker est toujours relu (jamais de vieille version en cache).
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
