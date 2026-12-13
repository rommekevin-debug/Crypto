import { z } from "zod";
import { moneroExplorerTx } from "@/lib/chains/monero";
import { UpstreamError } from "@/lib/http/errors";
import type { HttpGetter } from "./types";

/**
 * Monero via xmrchain.net (explorateur public, sans clé, appelé uniquement par le serveur).
 * Seules les données publiques d'une transaction sont disponibles : date, bloc, frais, nombre
 * d'entrées et de sorties. Les adresses et les montants sont masqués par le protocole.
 */
export const MONERO_SOURCE = "xmrchain.net";
const BASE = "https://xmrchain.net/api";
/** Unité atomique : 1 XMR = 10^12 piconero. */
export const XMR_DECIMALS = 12;

export interface MoneroTx {
  txid: string;
  /** null : transaction encore en attente (pas dans un bloc). */
  blockHeight: number | null;
  confirmations: number;
  /** Date du bloc (ISO, UTC) ; null si en attente. */
  time: string | null;
  /** Frais en piconero (chaîne décimale). */
  feeRaw: string;
  inputs: number;
  outputs: number;
  /** Taille de chaque groupe de signature (« anneau ») : 1 vraie pièce + leurres. */
  ringSize: number | null;
  /** Récompense de bloc (création de monnaie), pas un paiement. */
  coinbase: boolean;
  explorerUrl: string;
}

const txSchema = z.object({
  status: z.literal("success"),
  data: z.object({
    tx_hash: z.string().regex(/^[0-9a-f]{64}$/),
    block_height: z.number().int().nonnegative(),
    confirmations: z.number().int().nonnegative(),
    timestamp: z.number().int().nonnegative(),
    tx_fee: z.number().int().nonnegative(),
    coinbase: z.boolean(),
    mixin: z.number().int().nonnegative().optional(),
    inputs: z
      .array(z.object({ mixins: z.array(z.unknown()).optional() }))
      .nullable()
      .optional(),
    outputs: z.array(z.unknown()).nullable().optional(),
  }),
});

const failSchema = z.object({ status: z.literal("fail"), data: z.object({ title: z.string() }).optional() });

/** Transaction Monero par identifiant ; null si inconnue de la source. */
export async function getMoneroTransaction(txid: string, http: HttpGetter): Promise<MoneroTx | null> {
  if (!/^[0-9a-f]{64}$/.test(txid)) return null;
  const body = await http.getJson(`${BASE}/transaction/${txid}`, { ttlSeconds: 120, address: `tx:${txid}` });
  // La source répond « 200 » avec status « fail » quand elle ne connaît pas la transaction.
  if (failSchema.safeParse(body).success) return null;
  const parsed = txSchema.safeParse(body);
  if (!parsed.success) throw new UpstreamError(MONERO_SOURCE, 200, "réponse inattendue");
  const d = parsed.data.data;
  const inMempool = d.block_height === 0 && d.confirmations === 0;
  const inputs = d.inputs ?? [];
  const ring = inputs[0]?.mixins?.length ?? d.mixin ?? null;
  return {
    txid: d.tx_hash,
    blockHeight: inMempool ? null : d.block_height,
    confirmations: d.confirmations,
    time: inMempool || !d.timestamp ? null : new Date(d.timestamp * 1000).toISOString(),
    feeRaw: String(d.tx_fee),
    inputs: inputs.length,
    outputs: (d.outputs ?? []).length,
    ringSize: d.coinbase ? null : ring,
    coinbase: d.coinbase,
    explorerUrl: moneroExplorerTx(d.tx_hash),
  };
}
