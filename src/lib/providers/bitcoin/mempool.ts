import { z } from "zod";
import { NATIVE_ASSET, type UTXO_CHAINS } from "@/lib/chains/types";
import { UpstreamError, UpstreamNotFoundError } from "@/lib/http/errors";
import type {
  AddressSummary,
  AssetOption,
  BtcIo,
  ChainProvider,
  HttpGetter,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/** Réseaux à « UTXO » (mempool.space, litecoinspace.org, et Blockchair converti au même format). */
export type UtxoChain = (typeof UTXO_CHAINS)[number];

/* ---------- Schémas des réponses de l'API mempool.space (Esplora) ---------- */

const statsSchema = z.object({
  funded_txo_sum: z.number(),
  spent_txo_sum: z.number(),
  tx_count: z.number(),
});

export const mempoolAddressSchema = z.object({
  address: z.string(),
  chain_stats: statsSchema,
  mempool_stats: statsSchema,
});

const prevoutSchema = z
  .object({
    scriptpubkey_address: z.string().optional(),
    scriptpubkey_type: z.string(),
    value: z.number(),
  })
  .nullable()
  .optional();

export const mempoolTxSchema = z.object({
  txid: z.string(),
  fee: z.number().optional(),
  vin: z.array(
    z.object({
      txid: z.string(),
      vout: z.number(),
      is_coinbase: z.boolean().optional(),
      prevout: prevoutSchema,
    }),
  ),
  vout: z.array(
    z.object({
      scriptpubkey_address: z.string().optional(),
      scriptpubkey_type: z.string(),
      value: z.number(),
    }),
  ),
  status: z.object({
    confirmed: z.boolean(),
    block_height: z.number().optional(),
    block_time: z.number().optional(),
  }),
});
export type MempoolTx = z.infer<typeof mempoolTxSchema>;

const txListSchema = z.array(mempoolTxSchema);

/* ---------- Parseurs purs (testés avec des réponses enregistrées) ---------- */

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  return r.data;
}

export function parseMempoolTx(
  tx: MempoolTx,
  address: string,
  explorerBase: string,
  chain: UtxoChain = "bitcoin",
): Transfer {
  const inputs: BtcIo[] = tx.vin.map((v) => ({
    address: v.prevout?.scriptpubkey_address ?? null,
    value: String(v.prevout?.value ?? 0),
    scriptType: v.is_coinbase ? "coinbase" : (v.prevout?.scriptpubkey_type ?? "inconnu"),
  }));
  const outputs: BtcIo[] = tx.vout.map((o) => ({
    address: o.scriptpubkey_address ?? null,
    value: String(o.value),
    scriptType: o.scriptpubkey_type,
  }));

  const sum = (ios: BtcIo[]) => ios.reduce((acc, io) => acc + BigInt(io.value), BigInt(0));
  const sent = sum(inputs.filter((i) => i.address === address));
  const received = sum(outputs.filter((o) => o.address === address));
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x && x !== address))];

  let direction: Transfer["direction"];
  let raw: bigint;
  let counterparties: string[];
  if (sent === BigInt(0)) {
    direction = "in";
    raw = received;
    counterparties = uniq(inputs.map((i) => i.address));
  } else {
    const others = uniq(outputs.map((o) => o.address));
    if (others.length === 0) {
      direction = "self";
      raw = received;
      counterparties = [];
    } else {
      direction = "out";
      raw = sent - received; // débit net de l'adresse, frais inclus
      counterparties = others;
    }
  }

  return {
    chain,
    txid: tx.txid,
    time: tx.status.block_time ? new Date(tx.status.block_time * 1000).toISOString() : null,
    blockHeight: tx.status.block_height ?? null,
    status: tx.status.confirmed ? "confirmed" : "pending",
    direction,
    asset: NATIVE_ASSET[chain].symbol,
    contract: null,
    raw: (raw < BigInt(0) ? -raw : raw).toString(),
    decimals: 8,
    counterparties,
    explorerUrl: `${explorerBase}/tx/${tx.txid}`,
    btc: { inputs, outputs, fee: String(tx.fee ?? 0) },
  };
}

export function parseMempoolTxPage(
  data: unknown,
  address: string,
  explorerBase: string,
  source: string,
  chain: UtxoChain = "bitcoin",
): TransferPage {
  const txs = parse(txListSchema, data, source);
  const items = txs.map((t) => parseMempoolTx(t, address, explorerBase, chain));
  const lastConfirmed = [...txs].reverse().find((t) => t.status.confirmed);
  return { items, nextCursor: lastConfirmed ? lastConfirmed.txid : null };
}

export function parseMempoolAddress(data: unknown, source: string) {
  const a = parse(mempoolAddressSchema, data, source);
  const bal =
    BigInt(a.chain_stats.funded_txo_sum) -
    BigInt(a.chain_stats.spent_txo_sum) +
    BigInt(a.mempool_stats.funded_txo_sum) -
    BigInt(a.mempool_stats.spent_txo_sum);
  return {
    balance: bal.toString(),
    confirmedTxCount: a.chain_stats.tx_count,
    txCount: a.chain_stats.tx_count + a.mempool_stats.tx_count,
  };
}

/* ---------- Heuristique « entrées communes » (suggestion, jamais appliquée) ---------- */

export interface CommonInputSuggestion {
  address: string;
  txids: string[];
}

/** Signale les transactions qui ressemblent à un CoinJoin : l'heuristique n'y est pas fiable. */
export function looksLikeCoinJoin(t: Transfer): boolean {
  if (!t.btc || t.btc.inputs.length < 3) return false;
  const counts = new Map<string, number>();
  for (const o of t.btc.outputs) counts.set(o.value, (counts.get(o.value) ?? 0) + 1);
  return Math.max(0, ...counts.values()) >= 3;
}

/**
 * Heuristique des entrées communes : quand l'adresse consultée signe une transaction
 * avec d'autres adresses en entrée, ces adresses sont PROBABLEMENT contrôlées par la même entité.
 * Simple suggestion, marquée « probable » à l'écran ; aucun regroupement n'est appliqué.
 */
export function commonInputSuggestions(
  transfers: Transfer[],
  address: string,
): {
  suggestions: CommonInputSuggestion[];
  excludedCoinJoinTxids: string[];
} {
  const map = new Map<string, Set<string>>();
  const excluded: string[] = [];
  for (const t of transfers) {
    if (!t.btc || !t.btc.inputs.some((i) => i.address === address)) continue;
    if (looksLikeCoinJoin(t)) {
      excluded.push(t.txid);
      continue;
    }
    for (const i of t.btc.inputs) {
      if (!i.address || i.address === address) continue;
      if (!map.has(i.address)) map.set(i.address, new Set());
      map.get(i.address)!.add(t.txid);
    }
  }
  const suggestions = [...map.entries()]
    .map(([a, txids]) => ({ address: a, txids: [...txids] }))
    .sort((x, y) => y.txids.length - x.txids.length);
  return { suggestions, excludedCoinJoinTxids: excluded };
}

/* ---------- Fournisseur ---------- */

const MAX_EXTRA_PAGES_FOR_FIRST_SEEN = 4;

export class MempoolProvider implements ChainProvider {
  readonly id = "mempool.space";
  readonly assets: AssetOption[];

  constructor(
    private readonly apiBase: string,
    private readonly explorerBase: string,
    readonly sourceName = "mempool.space",
    readonly chain: UtxoChain = "bitcoin",
  ) {
    this.assets = [{ id: "native", label: NATIVE_ASSET[chain].symbol, contract: null, decimals: 8 }];
  }

  private url(path: string) {
    return `${this.apiBase}${path}`;
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const a = parseMempoolAddress(
      await http.getJson(this.url(`/address/${address}`), { ttlSeconds: 120, address }),
      this.sourceName,
    );

    let firstSeen: string | null = null;
    let lastSeen: string | null = null;
    let firstSeenNote: string | null = null;

    if (a.txCount > 0) {
      let page = await this.getTransfers(address, { asset: "native", cursor: null }, http);
      const confirmed = (p: TransferPage) => p.items.filter((t) => t.status === "confirmed");
      lastSeen = page.items.find((t) => t.time)?.time ?? null;
      let seen = confirmed(page).length;
      let oldest = confirmed(page).at(-1)?.time ?? null;
      let extra = 0;
      while (seen < a.confirmedTxCount && page.nextCursor && extra < MAX_EXTRA_PAGES_FOR_FIRST_SEEN) {
        page = await this.getTransfers(address, { asset: "native", cursor: page.nextCursor }, http);
        if (page.items.length === 0) break;
        seen += confirmed(page).length;
        oldest = confirmed(page).at(-1)?.time ?? oldest;
        extra++;
      }
      if (seen >= a.confirmedTxCount) firstSeen = oldest;
      else
        firstSeenNote = `Non déterminée : l'adresse compte ${a.confirmedTxCount} transactions confirmées ; seules les ${seen} plus récentes ont été parcourues pour ménager la source.`;
    }

    return {
      chain: this.chain,
      address,
      balances: [{ asset: NATIVE_ASSET[this.chain].symbol, contract: null, raw: a.balance, decimals: 8 }],
      txCount: a.txCount,
      tokenTransferCount: null,
      firstSeen,
      lastSeen,
      firstSeenNote,
      isContract: null,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    let data: unknown;
    try {
      data = await http.getJson(this.url(`/tx/${txid}`), { ttlSeconds: 300, address: `tx:${txid}` });
    } catch (e) {
      if (e instanceof UpstreamNotFoundError || (e instanceof UpstreamError && e.upstreamStatus === 400)) return null;
      throw e;
    }
    const tx = parse(mempoolTxSchema, data, this.sourceName);
    const t = parseMempoolTx(tx, "", this.explorerBase, this.chain);
    return {
      chain: this.chain,
      txid: tx.txid,
      time: t.time,
      blockHeight: t.blockHeight,
      status: t.status,
      fee: { asset: NATIVE_ASSET[this.chain].symbol, contract: null, raw: String(tx.fee ?? 0), decimals: 8 },
      explorerUrl: t.explorerUrl,
      movements: [],
      truncated: false,
      btc: t.btc,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    if (opts.cursor !== null && !/^[0-9a-f]{64}$/.test(opts.cursor)) {
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    }
    const path = opts.cursor ? `/address/${address}/txs/chain/${opts.cursor}` : `/address/${address}/txs`;
    // Les pages anciennes ne changent plus : cache long. La première page bouge : cache court.
    const data = await http.getJson(this.url(path), { ttlSeconds: opts.cursor ? 86400 : 120, address });
    return parseMempoolTxPage(data, address, this.explorerBase, this.sourceName, this.chain);
  }
}
