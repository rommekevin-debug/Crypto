import type { MetadataRoute } from "next";

/** Installation sur l'écran d'accueil : nom, icône et couleurs de l'application. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kryptoflux — analyse de flux crypto",
    short_name: "Kryptoflux",
    description: "Suivi de fonds crypto à partir de sources ouvertes.",
    lang: "fr",
    start_url: "/recherche",
    display: "standalone",
    background_color: "#efeee9",
    theme_color: "#fbfbf9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
