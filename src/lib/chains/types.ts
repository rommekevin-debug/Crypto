export const CHAINS = ["bitcoin", "litecoin", "ethereum", "base", "arbitrum", "optimism", "polygon", "avalanche", "bsc", "tron", "solana"] as const;
export type Chain = (typeof CHAINS)[number];

export const CHAIN_LABELS: Record<Chain, string> = {
  bitcoin: "Bitcoin",
  litecoin: "Litecoin",
  ethereum: "Ethereum",
  base: "Base",
  arbitrum: "Arbitrum",
  optimism: "Optimism",
  polygon: "Polygon",
  avalanche: "Avalanche",
  bsc: "BNB Chain",
  tron: "Tron",
  solana: "Solana",
};

/** Réseaux compatibles Ethereum : une même adresse 0x existe sur chacun d'eux. */
export const EVM_CHAINS = ["ethereum", "base", "arbitrum", "optimism", "polygon", "avalanche", "bsc"] as const satisfies readonly Chain[];
export type EvmChain = (typeof EVM_CHAINS)[number];
export const isEvm = (c: Chain): c is EvmChain => (EVM_CHAINS as readonly Chain[]).includes(c);
export const isUtxo = (c: Chain) => c === "bitcoin" || c === "litecoin";

/** Symbole et décimales de l'actif natif de chaque réseau. */
export const NATIVE_ASSET: Record<Chain, { symbol: string; decimals: number }> = {
  bitcoin: { symbol: "BTC", decimals: 8 },
  litecoin: { symbol: "LTC", decimals: 8 },
  ethereum: { symbol: "ETH", decimals: 18 },
  base: { symbol: "ETH", decimals: 18 },
  arbitrum: { symbol: "ETH", decimals: 18 },
  optimism: { symbol: "ETH", decimals: 18 },
  polygon: { symbol: "POL", decimals: 18 },
  avalanche: { symbol: "AVAX", decimals: 18 },
  bsc: { symbol: "BNB", decimals: 18 },
  tron: { symbol: "TRX", decimals: 6 },
  solana: { symbol: "SOL", decimals: 9 },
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
  evm: "Adresse compatible Ethereum (0x…)",
  tron: "Adresse Tron (T…)",
  solana: "Adresse Solana (32 à 44 caractères, sans 0, O, I ni l)",
};
