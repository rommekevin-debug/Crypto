import type { Chain } from "@/lib/chains/types";

/** Montant d'un actif, toujours en unités brutes (entier en chaîne) + décimales. */
export interface AssetAmount {
  asset: string; // symbole affiché : BTC, ETH, USDT…
  contract: string | null; // contrat du jeton, null pour l'actif natif
  raw: string;
  decimals: number;
}

/** Étiquette fournie par la source elle-même (ex. métadonnées publiques Blockscout). */
export interface ProviderTag {
  label: string;
  source: string;
}

export interface AddressSummary {
  chain: Chain;
  address: string;
  balances: AssetAmount[];
  txCount: number | null;
  /** Nombre de transferts de jetons, si la source le donne séparément. */
  tokenTransferCount: number | null;
  /** ISO 8601 UTC. null = inconnu. */
  firstSeen: string | null;
  lastSeen: string | null;
  /** Explique pourquoi firstSeen n'a pas pu être déterminé. */
  firstSeenNote: string | null;
  isContract: boolean | null;
  providerTags: ProviderTag[];
  explorerUrl: string;
}

export interface BtcIo {
  address: string | null; // null : script sans adresse (OP_RETURN, etc.)
  value: string; // satoshis
  scriptType: string;
}

export type Direction = "in" | "out" | "self";

/** Une ligne de la liste des transactions, vue depuis l'adresse consultée. */
export interface Transfer {
  chain: Chain;
  txid: string;
  /** ISO 8601 UTC ; null si non confirmée. */
  time: string | null;
  blockHeight: number | null;
  status: "confirmed" | "pending" | "failed";
  direction: Direction;
  asset: string;
  contract: string | null;
  /** Montant absolu (brut) reçu ou envoyé par l'adresse consultée. */
  raw: string;
  decimals: number;
  /** Contreparties (pour Bitcoin : toutes les adresses de l'autre côté). */
  counterparties: string[];
  explorerUrl: string;
  /** Bitcoin uniquement : toutes les entrées et sorties, sans rien masquer. */
  btc?: { inputs: BtcIo[]; outputs: BtcIo[]; fee: string };
}

export interface TransferPage {
  items: Transfer[];
  nextCursor: string | null;
}

/** Actifs consultables par blockchain (choix proposés à l'écran). */
export interface AssetOption {
  id: string; // "native", "USDT", "USDC", "ERC20"
  label: string;
  contract: string | null;
  decimals: number | null; // null : variable (tous jetons)
}

/** Client HTTP injecté : il gère cache, file d'attente, temporisation et journal d'audit. */
export interface HttpGetter {
  getJson(url: string, opts: { ttlSeconds: number; address: string }): Promise<unknown>;
}

/** Interface commune à toutes les sources de données blockchain. */
export interface ChainProvider {
  readonly id: string; // ex. "mempool.space", "blockscout"
  /** Nom lisible de la source, affiché et inscrit au journal d'audit. */
  readonly sourceName: string;
  readonly chain: Chain;
  readonly assets: AssetOption[];
  getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary>;
  getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage>;
}
