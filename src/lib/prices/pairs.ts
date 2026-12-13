import type { Chain } from "@/lib/chains/types";

/**
 * Cours en euros : paires publiques de la plateforme Kraken (API publique, sans clé).
 * Seuls les actifs natifs et les jetons stables officiels (contrats vérifiés) sont valorisés :
 * un jeton qui se fait appeler « USDT » sur un autre contrat n'a aucune valeur garantie.
 */
export const PRICE_PAIRS = [
  "XBTEUR",
  "ETHEUR",
  "TRXEUR",
  "LTCEUR",
  "POLEUR",
  "BNBEUR",
  "SOLEUR",
  "AVAXEUR",
  "XDGEUR",
  "BCHEUR",
  "ZECEUR",
  "XRPEUR",
  "TONEUR",
  "USDTEUR",
  "USDCEUR",
] as const;
export type PricePair = (typeof PRICE_PAIRS)[number];

export const PRICE_SOURCE = "Kraken (API publique, moyenne pondérée des échanges en EUR)";

const NATIVE: Partial<Record<Chain, PricePair>> = {
  bitcoin: "XBTEUR",
  litecoin: "LTCEUR",
  ethereum: "ETHEUR",
  base: "ETHEUR",
  arbitrum: "ETHEUR",
  optimism: "ETHEUR",
  dogecoin: "XDGEUR",
  bitcoincash: "BCHEUR",
  zcash: "ZECEUR",
  xrp: "XRPEUR",
  ton: "TONEUR",
  avalanche: "AVAXEUR",
  polygon: "POLEUR",
  bsc: "BNBEUR",
  solana: "SOLEUR",
  tron: "TRXEUR",
};

/** Contrats officiels des jetons stables (en minuscules, sauf Tron et Solana dont la casse compte). */
export const OFFICIAL_STABLES: Record<string, { chain: Chain; symbol: "USDT" | "USDC" }> = {
  "0xdac17f958d2ee523a2206206994597c13d831ec7": { chain: "ethereum", symbol: "USDT" },
  "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": { chain: "ethereum", symbol: "USDC" },
  TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t: { chain: "tron", symbol: "USDT" },
  TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8: { chain: "tron", symbol: "USDC" },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { chain: "solana", symbol: "USDT" },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: { chain: "solana", symbol: "USDC" },
  EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs: { chain: "ton", symbol: "USDT" },
  "0xfde4c96c8593536e31f229ea8f37b2ada2699bb2": { chain: "base", symbol: "USDT" },
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913": { chain: "base", symbol: "USDC" },
  "0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9": { chain: "arbitrum", symbol: "USDT" },
  "0xaf88d065e77c8cc2239327c5edb3a432268e5831": { chain: "arbitrum", symbol: "USDC" },
  "0x94b008aa00579c1307b0ef2c499ad98a8ce58e58": { chain: "optimism", symbol: "USDT" },
  "0x0b2c639c533813f4aa9d7837caf62653d097ff85": { chain: "optimism", symbol: "USDC" },
  "0x9702230a8ea53601f5cd2dc00fdbc13d4df4a8c7": { chain: "avalanche", symbol: "USDT" },
  "0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e": { chain: "avalanche", symbol: "USDC" },
  "0xc2132d05d31c914a87c6611c10748aeb04b58e8f": { chain: "polygon", symbol: "USDT" },
  "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359": { chain: "polygon", symbol: "USDC" },
  "0x55d398326f99059ff775485246999027b3197955": { chain: "bsc", symbol: "USDT" },
  "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d": { chain: "bsc", symbol: "USDC" },
};

export function officialStable(chain: Chain, contract: string | null): "USDT" | "USDC" | null {
  if (!contract) return null;
  const s = OFFICIAL_STABLES[contract] ?? OFFICIAL_STABLES[contract.toLowerCase()];
  return s && s.chain === chain ? s.symbol : null;
}

/** Paire de cotation d'un actif, ou null s'il n'est pas valorisable de façon fiable. */
export function pricePair(chain: Chain, contract: string | null): PricePair | null {
  if (!contract) return NATIVE[chain] ?? null;
  const s = officialStable(chain, contract);
  return s ? (`${s}EUR` as PricePair) : null;
}

export interface EurPrice {
  /** Prix d'une unité en euros (chaîne décimale). */
  eur: string;
  /** « jour » : moyenne du jour UTC ; « semaine » : moyenne de la semaine (dates anciennes). */
  basis: "jour" | "semaine";
  /** Début de la période de cotation (AAAA-MM-JJ, UTC). */
  from: string;
}

export const priceKey = (pair: PricePair, date: string) => `${pair}|${date}`;

/**
 * Valeur en euros d'un montant brut, calcul exact en entiers puis arrondi au centime.
 * Renvoie un nombre de centimes (bigint).
 */
export function valueCents(raw: string, decimals: number, eur: string): bigint {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(eur.trim());
  if (!m || !/^\d+$/.test(raw)) return BigInt(0);
  const frac = m[2] ?? "";
  const price = BigInt(m[1] + frac); // prix × 10^frac.length
  const num = BigInt(raw) * price * BigInt(100);
  const den = BigInt(10) ** BigInt(decimals + frac.length);
  return (num + den / BigInt(2)) / den;
}

export function formatEurCents(c: bigint): string {
  if (c === BigInt(0)) return "< 0,01 €";
  const s = c.toString().padStart(3, "0");
  const int = s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${int},${s.slice(-2)} €`;
}

export type PriceTable = Record<string, EurPrice | null>;

/** Demandes de cours nécessaires pour une liste de montants datés. */
export function priceRequests(
  items: { chain: Chain; contract: string | null; time: string | null }[],
): { pair: PricePair; date: string }[] {
  const out = new Map<string, { pair: PricePair; date: string }>();
  for (const it of items) {
    const pair = pricePair(it.chain, it.contract);
    if (pair && it.time) out.set(priceKey(pair, it.time.slice(0, 10)), { pair, date: it.time.slice(0, 10) });
  }
  return [...out.values()];
}

type Valued = {
  chain: Chain;
  contract: string | null;
  raw: string | null;
  decimals: number | null;
  time: string | null;
};

/** Valeur en centimes d'un montant daté, d'après une table de cours ; null si non valorisable. */
export function eurCents(prices: PriceTable | undefined, it: Valued): { cents: bigint; weekly: boolean } | null {
  if (!prices || it.raw === null || it.decimals === null || !it.time) return null;
  const pair = pricePair(it.chain, it.contract);
  const p = pair ? prices[priceKey(pair, it.time.slice(0, 10))] : null;
  return p ? { cents: valueCents(it.raw, it.decimals, p.eur), weekly: p.basis === "semaine" } : null;
}

/** Valeur en euros pour un document (« 1 234,56 € », mention si cours hebdomadaire), ou null. */
export function eurText(prices: PriceTable | undefined, it: Valued): string | null {
  const v = eurCents(prices, it);
  return v ? `${formatEurCents(v.cents)}${v.weekly ? " (cours hebdo.)" : ""}` : null;
}

/** Valeur pour un tableur : « 1234,56 » (sans séparateur de milliers ni symbole). */
export function eurPlain(prices: PriceTable | undefined, it: Valued): string {
  const v = eurCents(prices, it);
  if (!v) return "";
  const s = v.cents.toString().padStart(3, "0");
  return `${s.slice(0, -2)},${s.slice(-2)}`;
}
