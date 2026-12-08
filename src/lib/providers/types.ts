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
  /**
   * Précision utile à l'enquête, affichée sous la ligne : tag de destination XRP, commentaire TON,
   * montant parti vers la partie blindée de Zcash…
   */
  note?: string;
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
  /** GET, ou POST JSON si `body` est fourni (lecture de contrat). */
  getJson(url: string, opts: { ttlSeconds: number; address: string; body?: unknown }): Promise<unknown>;
}

/** État de gel d'un jeton stable par son émetteur (Tether, Circle) pour une adresse. */
export interface FreezeStatus {
  asset: "USDT" | "USDC";
  contract: string;
  issuer: "Tether" | "Circle";
  /** true : adresse bloquée par l'émetteur ; false : non bloquée ; null : vérification impossible. */
  frozen: boolean | null;
}

/** Un mouvement de fonds à l'intérieur d'une transaction (hors détail entrées/sorties Bitcoin). */
export interface Movement {
  from: string | null;
  to: string | null;
  asset: string;
  contract: string | null;
  raw: string;
  decimals: number;
}

/** Détail d'une transaction recherchée par son identifiant (txid). */
export interface TxDetail {
  chain: Chain;
  txid: string;
  time: string | null;
  blockHeight: number | null;
  status: "confirmed" | "pending" | "failed";
  fee: AssetAmount | null;
  explorerUrl: string;
  movements: Movement[];
  /** true si la source n'a renvoyé qu'une partie des transferts de jetons. */
  truncated: boolean;
  btc?: { inputs: BtcIo[]; outputs: BtcIo[]; fee: string };
  /** Même rôle que Transfer.note. */
  note?: string;
}

/** Vue rapide d'une adresse sur un réseau : sert à repérer sur quels réseaux EVM elle a servi. */
export interface ChainActivity {
  /** true : au moins une transaction, un transfert de jeton ou un solde non nul. */
  active: boolean;
  balances: AssetAmount[];
  /** Transactions + transferts de jetons, si la source le donne ; null sinon. */
  txCount: number | null;
}

/** Progression d'une lecture en plusieurs appels : `done` éléments lus sur `total` prévus. */
export type ProgressFn = (done: number, total: number) => void;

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
    opts: { asset: string; cursor: string | null; onProgress?: ProgressFn },
    http: HttpGetter,
  ): Promise<TransferPage>;
  /** Transaction par identifiant ; null si la source ne la connaît pas. */
  getTransaction?(txid: string, http: HttpGetter): Promise<TxDetail | null>;
  /** Vue rapide (solde, activité) pour l'analyse multi-réseaux d'une adresse 0x. */
  getActivity?(address: string, http: HttpGetter): Promise<ChainActivity>;
  /** Liste noire des émetteurs de jetons stables (facultatif selon le réseau). */
  getFreezeStatus?(address: string, http: HttpGetter): Promise<FreezeStatus[]>;
}
