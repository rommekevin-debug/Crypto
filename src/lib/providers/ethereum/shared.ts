import type { Transfer } from "../types";

/* Petits outils communs aux sources des réseaux compatibles Ethereum (Blockscout, Etherscan, Ankr). */

/** Deux adresses 0x identiques, sans tenir compte des majuscules. */
export const same = (a: string | null | undefined, b: string) => !!a && a.toLowerCase() === b.toLowerCase();

/** Sens d'un mouvement vu depuis l'adresse consultée. */
export function direction(
  from: string | null | undefined,
  to: string | null | undefined,
  address: string,
): Transfer["direction"] {
  const isFrom = same(from, address);
  const isTo = same(to, address);
  if (isFrom && isTo) return "self";
  return isFrom ? "out" : "in";
}

/** Nombre hexadécimal (« 0x1a ») → entier décimal en chaîne ; « 0 » si la valeur est absente ou invalide. */
export const hexToDec = (h: string | null | undefined) =>
  h && /^0x[0-9a-f]*$/i.test(h) ? BigInt(h === "0x" ? "0x0" : h).toString() : "0";

/** Sujet d'un journal d'événement (32 octets) → adresse 0x (les 20 derniers octets). */
export const topicToAddress = (t: string) => `0x${t.slice(-40)}`;

/** Horodatage en secondes (nombre, chaîne décimale ou hexadécimale) → ISO 8601 UTC. */
export function secondsToIso(v: number | string | null | undefined): string | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : /^0x/i.test(v) ? Number(hexToDec(v)) : Number(v);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}
