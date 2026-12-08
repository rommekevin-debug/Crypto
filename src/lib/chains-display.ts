import type { Chain } from "@/lib/chains/types";

/** Réseaux pris en charge, pour l'affichage (icône, couleur et forme d'adresse). */
export const CHAIN_CHIPS: readonly { chain: Chain; name: string; hint: string; color: string }[] = [
  { chain: "bitcoin", name: "Bitcoin", hint: "1… · 3… · bc1…", color: "#f7931a" },
  { chain: "litecoin", name: "Litecoin", hint: "L… · M… · ltc1…", color: "#5b7fc7" },
  { chain: "dogecoin", name: "Dogecoin", hint: "D…", color: "#c2a633" },
  { chain: "bitcoincash", name: "Bitcoin Cash", hint: "bitcoincash:q…", color: "#0ac18e" },
  { chain: "zcash", name: "Zcash", hint: "t1… · t3… (transparent)", color: "#f4b728" },
  { chain: "ethereum", name: "Ethereum", hint: "0x…", color: "#627eea" },
  { chain: "base", name: "Base", hint: "0x…", color: "#0052ff" },
  { chain: "arbitrum", name: "Arbitrum", hint: "0x…", color: "#28a0f0" },
  { chain: "optimism", name: "Optimism", hint: "0x…", color: "#ff0420" },
  { chain: "polygon", name: "Polygon", hint: "0x…", color: "#8247e5" },
  { chain: "avalanche", name: "Avalanche", hint: "0x…", color: "#e84142" },
  { chain: "bsc", name: "BNB Chain", hint: "0x…", color: "#f0b90b" },
  { chain: "tron", name: "Tron", hint: "T…", color: "#eb0029" },
  { chain: "solana", name: "Solana", hint: "32 à 44 caractères", color: "#9945ff" },
  { chain: "xrp", name: "XRP", hint: "r…", color: "#23292f" },
  { chain: "ton", name: "TON", hint: "EQ… · UQ…", color: "#0098ea" },
] as const;
