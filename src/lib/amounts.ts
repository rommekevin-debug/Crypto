/**
 * Conversion exacte des montants (aucun nombre à virgule flottante).
 * Les montants bruts sont des entiers dans la plus petite unité :
 * satoshi (BTC, 8 décimales), wei (ETH, 18), sun (TRX, 6), unités de jeton (décimales du contrat).
 */

export const DECIMALS = {
  BTC: 8,
  ETH: 18,
  TRX: 6,
} as const;

export function toBigInt(raw: string | number | bigint): bigint {
  if (typeof raw === "bigint") return raw;
  if (typeof raw === "number") {
    if (!Number.isSafeInteger(raw)) throw new Error(`Montant non entier ou trop grand : ${raw}`);
    return BigInt(raw);
  }
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) throw new Error(`Montant brut invalide : « ${raw} »`);
  return BigInt(s);
}

/** Montant brut → chaîne décimale exacte, point comme séparateur (ex. "0.00012"). */
export function formatUnits(raw: string | number | bigint, decimals: number): string {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 77) {
    throw new Error(`Nombre de décimales invalide : ${decimals}`);
  }
  const v = toBigInt(raw);
  const neg = v < BigInt(0);
  const abs = neg ? -v : v;
  const base = BigInt(10) ** BigInt(decimals);
  const int = abs / base;
  const frac = abs % base;
  let out = int.toString();
  if (decimals > 0 && frac > BigInt(0)) {
    out += "." + frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  }
  return neg ? `-${out}` : out;
}

/** Chaîne décimale saisie (point ou virgule) → montant brut. Refuse plus de décimales que l'actif n'en a. */
export function parseUnits(input: string, decimals: number): bigint {
  const s = input.trim().replace(/\s/g, "").replace(",", ".");
  const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[1] === "" && (m[2] ?? "") === "")) throw new Error(`Montant invalide : « ${input} »`);
  const int = m[1] || "0";
  const frac = (m[2] ?? "").replace(/0+$/, "");
  if (frac.length > decimals) {
    throw new Error(`Trop de décimales : cet actif en accepte au plus ${decimals}.`);
  }
  return BigInt(int) * BigInt(10) ** BigInt(decimals) + BigInt((frac || "0").padEnd(decimals, "0"));
}

/** Affichage français : espace fine insécable pour les milliers, virgule décimale. Exact. */
export function formatFr(raw: string | number | bigint, decimals: number): string {
  const plain = formatUnits(raw, decimals);
  const neg = plain.startsWith("-");
  const [int, frac] = (neg ? plain.slice(1) : plain).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${neg ? "-" : ""}${grouped}${frac ? `,${frac}` : ""}`;
}

/**
 * Compare un montant brut (avec ses décimales) à un seuil saisi en unités lisibles,
 * quel que soit le nombre de décimales du seuil. Renvoie true si montant ≥ seuil.
 */
export function isAtLeast(raw: string | bigint, decimals: number, min: string): boolean {
  const s = min.trim().replace(/\s/g, "").replace(",", ".");
  const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[1] === "" && (m[2] ?? "") === "")) throw new Error(`Montant invalide : « ${min} »`);
  const frac = m[2] ?? "";
  const minScaled = BigInt((m[1] || "0") + frac); // seuil × 10^frac.length
  const ten = BigInt(10);
  // raw / 10^decimals ≥ minScaled / 10^frac.length  ⇔  raw × 10^frac.length ≥ minScaled × 10^decimals
  return toBigInt(raw) * ten ** BigInt(frac.length) >= minScaled * ten ** BigInt(decimals);
}
