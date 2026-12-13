import { z } from "zod";
import { NATIVE_ASSET } from "@/lib/chains/types";
import { UpstreamError } from "@/lib/http/errors";
import { type MempoolTx, parseMempoolTx } from "../bitcoin/mempool";
import type {
  AddressSummary,
  AssetOption,
  ChainProvider,
  HttpGetter,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/**
 * Dogecoin, Bitcoin Cash et Zcash (partie transparente) via Blockchair : API publique sans clé
 * (1 440 requêtes par jour et par adresse IP sans clé ; une clé, payante, lève cette limite).
 * Les réponses sont converties au format mempool/Esplora pour réutiliser la lecture « Bitcoin »
 * (entrées, sorties, monnaie rendue, entrées communes).
 */
export type BlockchairChain = "dogecoin" | "bitcoincash" | "zcash";

const SLUG: Record<BlockchairChain, string> = { dogecoin: "dogecoin", bitcoincash: "bitcoin-cash", zcash: "zcash" };

/** Transactions détaillées par appel (maximum de l'API). */
export const PAGE = 10;

const ctx = z.object({ code: z.number(), state: z.number().optional() }).passthrough();

const addressSchema = z.object({
  data: z.record(
    z.string(),
    z.object({
      address: z.object({
        balance: z.number(),
        transaction_count: z.number().nullable().optional(),
        first_seen_receiving: z.string().nullable().optional(),
        last_seen_receiving: z.string().nullable().optional(),
        first_seen_spending: z.string().nullable().optional(),
        last_seen_spending: z.string().nullable().optional(),
        type: z.string().nullable().optional(),
      }),
      transactions: z.array(z.string()),
    }),
  ),
  context: ctx,
});

const io = z.object({
  recipient: z.string().nullable().optional(),
  value: z.number(),
  type: z.string().nullable().optional(),
});

const txSchema = z.object({
  transaction: z.object({
    hash: z.string(),
    block_id: z.number(),
    time: z.string(),
    fee: z.number(),
    is_coinbase: z.boolean().optional(),
  }),
  inputs: z.array(io),
  outputs: z.array(io),
});

const txsSchema = z.object({ data: z.union([z.record(z.string(), txSchema), z.array(z.never())]), context: ctx });

const formatZec = (zat: bigint) => {
  const s = zat.toString().padStart(9, "0");
  return `${s.slice(0, -8)},${s.slice(-8)}`.replace(/,?0+$/, "");
};

/** « 2026-12-08 10:13:01 » (UTC) → secondes. */
const toSeconds = (s: string) => Math.floor(Date.parse(`${s.replace(" ", "T")}Z`) / 1000);
const toIso = (s: string | null | undefined) => (s ? new Date(`${s.replace(" ", "T")}Z`).toISOString() : null);

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  return r.data;
}

/** Conversion d'une transaction Blockchair au format mempool/Esplora. */
export function blockchairToMempool(t: z.infer<typeof txSchema>): MempoolTx {
  const confirmed = t.transaction.block_id > 0;
  return {
    txid: t.transaction.hash,
    fee: t.transaction.fee,
    vin: t.inputs.map((i, n) => ({
      txid: "",
      vout: n,
      is_coinbase: t.transaction.is_coinbase ?? false,
      prevout: {
        scriptpubkey_address: i.recipient ?? undefined,
        scriptpubkey_type: i.type ?? "inconnu",
        value: i.value,
      },
    })),
    vout: t.outputs.map((o) => ({
      scriptpubkey_address: o.recipient ?? undefined,
      scriptpubkey_type: o.type ?? "inconnu",
      value: o.value,
    })),
    status: {
      confirmed,
      ...(confirmed ? { block_height: t.transaction.block_id, block_time: toSeconds(t.transaction.time) } : {}),
    },
  };
}

export class BlockchairProvider implements ChainProvider {
  readonly id = "blockchair";
  readonly assets: AssetOption[];

  constructor(
    private readonly apiBase: string,
    readonly chain: BlockchairChain,
    readonly sourceName = "Blockchair",
  ) {
    this.assets = [{ id: "native", label: NATIVE_ASSET[chain].symbol, contract: null, decimals: 8 }];
  }

  private url(path: string) {
    return `${this.apiBase}/${SLUG[this.chain]}${path}`;
  }

  private explorer(kind: "transaction" | "address", id: string) {
    return `https://blockchair.com/${SLUG[this.chain]}/${kind}/${id}`;
  }

  private async address(address: string, offset: number, http: HttpGetter, ttlSeconds: number) {
    const data = await http.getJson(this.url(`/dashboards/address/${address}?limit=${PAGE}&offset=${offset}`), {
      ttlSeconds,
      address,
    });
    const a = parse(addressSchema, data, this.sourceName);
    const row = a.data[address] ?? Object.values(a.data)[0];
    if (!row) throw new UpstreamError(this.sourceName, null, "adresse absente de la réponse");
    return row;
  }

  private async details(hashes: string[], http: HttpGetter, address: string): Promise<MempoolTx[]> {
    if (hashes.length === 0) return [];
    const data = await http.getJson(this.url(`/dashboards/transactions/${hashes.join(",")}`), {
      ttlSeconds: 600,
      address,
    });
    const r = parse(txsSchema, data, this.sourceName);
    const map = Array.isArray(r.data) ? {} : r.data;
    return hashes.flatMap((h) => (map[h] ? [blockchairToMempool(map[h])] : []));
  }

  private transfer(tx: MempoolTx, address: string): Transfer {
    const t: Transfer = {
      ...parseMempoolTx(tx, address, "", this.chain),
      explorerUrl: this.explorer("transaction", tx.txid),
    };
    if (this.chain !== "zcash") return t;
    // Zcash : ce qui entre ou sort de la partie blindée n'apparaît pas dans les entrées et sorties visibles.
    const sum = (xs: { value: number }[]) => xs.reduce((a, x) => a + BigInt(x.value), BigInt(0));
    const ins = sum(tx.vin.map((v) => ({ value: v.prevout?.value ?? 0 })));
    const outs = sum(tx.vout);
    const toShielded = ins - outs - BigInt(tx.fee ?? 0);
    if (toShielded > BigInt(0) && tx.vin.length > 0 && !tx.vin[0].is_coinbase) {
      const note = `${formatZec(toShielded)} ZEC partis vers la partie blindée (destinataire et montant masqués)`;
      // Tout est parti vers la partie blindée : c'est une sortie, pas un envoi à soi-même.
      if (t.direction === "self" && address) {
        const sent = sum(
          tx.vin
            .filter((v) => v.prevout?.scriptpubkey_address === address)
            .map((v) => ({ value: v.prevout?.value ?? 0 })),
        );
        const back = sum(tx.vout.filter((o) => o.scriptpubkey_address === address));
        return { ...t, direction: "out", raw: (sent - back).toString(), note };
      }
      return { ...t, note };
    }
    if (toShielded < BigInt(0))
      return { ...t, note: `${formatZec(-toShielded)} ZEC venus de la partie blindée (expéditeur masqué)` };
    return t;
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const row = await this.address(address, 0, http, 120);
    const a = row.address;
    const times = [a.first_seen_receiving, a.first_seen_spending].filter((x): x is string => !!x).sort();
    const last = [a.last_seen_receiving, a.last_seen_spending]
      .filter((x): x is string => !!x)
      .sort()
      .at(-1);
    return {
      chain: this.chain,
      address,
      balances: [{ asset: NATIVE_ASSET[this.chain].symbol, contract: null, raw: String(a.balance), decimals: 8 }],
      txCount: a.transaction_count ?? row.transactions.length,
      tokenTransferCount: null,
      firstSeen: toIso(times[0]),
      lastSeen: toIso(last),
      firstSeenNote: null,
      isContract: null,
      providerTags: [],
      explorerUrl: this.explorer("address", address),
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    if (opts.cursor !== null && !/^\d{1,7}$/.test(opts.cursor))
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    const offset = opts.cursor ? Number(opts.cursor) : 0;
    const row = await this.address(address, offset, http, offset ? 3600 : 120);
    const txs = await this.details(row.transactions, http, address);
    const total = row.address.transaction_count ?? 0;
    const next = offset + row.transactions.length;
    return {
      items: txs.map((t) => this.transfer(t, address)),
      nextCursor: row.transactions.length === PAGE && next < total ? String(next) : null,
    };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const [tx] = await this.details([txid], http, `tx:${txid}`);
    if (!tx) return null;
    const t = this.transfer(tx, "");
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
      ...(t.note ? { note: t.note } : {}),
    };
  }
}
