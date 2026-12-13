export const CHAINS = [
  "bitcoin",
  "litecoin",
  "dogecoin",
  "bitcoincash",
  "zcash",
  "ethereum",
  "base",
  "arbitrum",
  "optimism",
  "polygon",
  "avalanche",
  "bsc",
  "tron",
  "solana",
  "xrp",
  "ton",
] as const;
export type Chain = (typeof CHAINS)[number];

export const CHAIN_LABELS: Record<Chain, string> = {
  bitcoin: "Bitcoin",
  litecoin: "Litecoin",
  dogecoin: "Dogecoin",
  bitcoincash: "Bitcoin Cash",
  zcash: "Zcash",
  ethereum: "Ethereum",
  base: "Base",
  arbitrum: "Arbitrum",
  optimism: "Optimism",
  polygon: "Polygon",
  avalanche: "Avalanche",
  bsc: "BNB Chain",
  tron: "Tron",
  solana: "Solana",
  xrp: "XRP Ledger",
  ton: "TON",
};

/** Réseaux compatibles Ethereum : une même adresse 0x existe sur chacun d'eux. */
export const EVM_CHAINS = [
  "ethereum",
  "base",
  "arbitrum",
  "optimism",
  "polygon",
  "avalanche",
  "bsc",
] as const satisfies readonly Chain[];
export type EvmChain = (typeof EVM_CHAINS)[number];
export const isEvm = (c: Chain): c is EvmChain => (EVM_CHAINS as readonly Chain[]).includes(c);
/** Réseaux à « pièces » (entrées et sorties), suivis comme Bitcoin. */
export const UTXO_CHAINS = [
  "bitcoin",
  "litecoin",
  "dogecoin",
  "bitcoincash",
  "zcash",
] as const satisfies readonly Chain[];
export const isUtxo = (c: Chain) => (UTXO_CHAINS as readonly Chain[]).includes(c);

/** Symbole et décimales de l'actif natif de chaque réseau. */
export const NATIVE_ASSET: Record<Chain, { symbol: string; decimals: number }> = {
  bitcoin: { symbol: "BTC", decimals: 8 },
  litecoin: { symbol: "LTC", decimals: 8 },
  dogecoin: { symbol: "DOGE", decimals: 8 },
  bitcoincash: { symbol: "BCH", decimals: 8 },
  zcash: { symbol: "ZEC", decimals: 8 },
  ethereum: { symbol: "ETH", decimals: 18 },
  base: { symbol: "ETH", decimals: 18 },
  arbitrum: { symbol: "ETH", decimals: 18 },
  optimism: { symbol: "ETH", decimals: 18 },
  polygon: { symbol: "POL", decimals: 18 },
  avalanche: { symbol: "AVAX", decimals: 18 },
  bsc: { symbol: "BNB", decimals: 18 },
  tron: { symbol: "TRX", decimals: 6 },
  solana: { symbol: "SOL", decimals: 9 },
  xrp: { symbol: "XRP", decimals: 6 },
  ton: { symbol: "TON", decimals: 9 },
};

export type AddressKind =
  | "btc-p2pkh"
  | "btc-p2sh"
  | "btc-segwit-v0"
  | "btc-taproot"
  | "btc-segwit"
  | "ltc-p2pkh"
  | "ltc-p2sh"
  | "ltc-segwit"
  | "doge-p2pkh"
  | "doge-p2sh"
  | "bch-p2pkh"
  | "bch-p2sh"
  | "zec-t1"
  | "zec-t3"
  | "xrp"
  | "ton"
  | "evm"
  | "tron"
  | "solana";

export const ADDRESS_KIND_LABELS: Record<AddressKind, string> = {
  "btc-p2pkh": "Bitcoin « legacy » (P2PKH, commence par 1)",
  "btc-p2sh": "Bitcoin P2SH (commence par 3)",
  "btc-segwit-v0": "Bitcoin SegWit bech32 (bc1q…)",
  "btc-taproot": "Bitcoin Taproot bech32m (bc1p…)",
  "btc-segwit": "Bitcoin SegWit (version future)",
  "ltc-p2pkh": "Litecoin « legacy » (commence par L)",
  "ltc-p2sh": "Litecoin P2SH (commence par M)",
  "ltc-segwit": "Litecoin SegWit (ltc1…)",
  "doge-p2pkh": "Dogecoin (commence par D)",
  "doge-p2sh": "Dogecoin P2SH (commence par A ou 9)",
  "bch-p2pkh": "Bitcoin Cash (bitcoincash:q…)",
  "bch-p2sh": "Bitcoin Cash P2SH (bitcoincash:p…)",
  "zec-t1": "Zcash transparente (t1…) : traçable",
  "zec-t3": "Zcash transparente P2SH (t3…) : traçable",
  xrp: "Adresse XRP (r…)",
  ton: "Adresse TON (EQ…, UQ… et 0:… désignent le même compte)",
  evm: "Adresse compatible Ethereum (0x…)",
  tron: "Adresse Tron (T…)",
  solana: "Adresse Solana (32 à 44 caractères, sans 0, O, I ni l)",
};
