export const CHAINS = ["bitcoin", "ethereum", "tron"] as const;
export type Chain = (typeof CHAINS)[number];

export const CHAIN_LABELS: Record<Chain, string> = {
  bitcoin: "Bitcoin",
  ethereum: "Ethereum",
  tron: "Tron",
};

export type AddressKind =
  | "btc-p2pkh"
  | "btc-p2sh"
  | "btc-segwit-v0"
  | "btc-taproot"
  | "btc-segwit"
  | "evm"
  | "tron";

export const ADDRESS_KIND_LABELS: Record<AddressKind, string> = {
  "btc-p2pkh": "Bitcoin « legacy » (P2PKH, commence par 1)",
  "btc-p2sh": "Bitcoin P2SH (commence par 3)",
  "btc-segwit-v0": "Bitcoin SegWit bech32 (bc1q…)",
  "btc-taproot": "Bitcoin Taproot bech32m (bc1p…)",
  "btc-segwit": "Bitcoin SegWit (version future)",
  evm: "Adresse Ethereum (0x…)",
  tron: "Adresse Tron (T…)",
};
