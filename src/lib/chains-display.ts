/** Réseaux pris en charge, pour l'affichage (pastille de couleur et forme d'adresse). */
export const CHAIN_CHIPS = [
  { name: "Bitcoin", hint: "1… · 3… · bc1…", color: "#f7931a" },
  { name: "Litecoin", hint: "L… · M… · ltc1…", color: "#5b7fc7" },
  { name: "Ethereum", hint: "0x…", color: "#627eea" },
  { name: "Base", hint: "0x…", color: "#0052ff" },
  { name: "Arbitrum", hint: "0x…", color: "#28a0f0" },
  { name: "Polygon", hint: "0x…", color: "#8247e5" },
  { name: "BNB Chain", hint: "0x…", color: "#f0b90b" },
  { name: "Tron", hint: "T…", color: "#eb0029" },
  { name: "Solana", hint: "32 à 44 caractères", color: "#9945ff" },
] as const;
