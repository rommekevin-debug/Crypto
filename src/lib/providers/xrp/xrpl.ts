import { z } from "zod";
import { UpstreamError } from "@/lib/http/errors";
import type {
  AddressSummary,
  AssetOption,
  ChainProvider,
  HttpGetter,
  Movement,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/**
 * XRP Ledger par un nœud public (JSON-RPC, sans clé ; par défaut xrplcluster.com, nœuds à historique complet).
 * Seuls les paiements en XRP sont listés ; les jetons émis sur le XRP Ledger (IOU) ne le sont pas.
 * Le « tag de destination » est capital : une plateforme reçoit tous ses clients sur une même adresse
 * et les distingue par ce numéro, à indiquer dans la réquisition.
 */

/** Les dates XRPL comptent les secondes depuis le 1er janvier 2000 (UTC). */
const RIPPLE_EPOCH = 946684800;
const isoOf = (d: number | undefined) => (d === undefined ? null : new Date((d + RIPPLE_EPOCH) * 1000).toISOString());

const rpcError = z.object({ result: z.object({ status: z.literal("error"), error: z.string() }).passthrough() });

const txSchema = z
  .object({
    Account: z.string(),
    TransactionType: z.string(),
    Destination: z.string().optional(),
    DestinationTag: z.number().optional(),
    SourceTag: z.number().optional(),
    Amount: z
      .union([z.string(), z.object({ currency: z.string(), issuer: z.string().optional(), value: z.string() })])
      .optional(),
    Fee: z.string(),
    hash: z.string(),
    date: z.number().optional(),
    ledger_index: z.number().optional(),
  })
  .passthrough();

const metaSchema = z
  .object({
    TransactionResult: z.string(),
    delivered_amount: z.union([z.string(), z.object({}).passthrough()]).optional(),
  })
  .passthrough();

const accountTxSchema = z.object({
  result: z.object({
    transactions: z.array(
      z.object({ tx: txSchema, meta: z.union([metaSchema, z.string()]), validated: z.boolean().optional() }),
    ),
    marker: z.object({ ledger: z.number(), seq: z.number() }).optional(),
  }),
});

const accountInfoSchema = z.object({
  result: z
    .object({ account_data: z.object({ Balance: z.string(), Sequence: z.number() }).passthrough() })
    .passthrough(),
});

const txResultSchema = z.object({
  result: txSchema.extend({ meta: metaSchema.optional(), validated: z.boolean().optional() }),
});

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  return r.data;
}

/** Montant XRP (en « drops », 1 XRP = 1 000 000) réellement livré ; null pour un jeton émis (IOU). */
function deliveredDrops(tx: z.infer<typeof txSchema>, meta: z.infer<typeof metaSchema> | null): string | null {
  const d = meta?.delivered_amount;
  if (typeof d === "string") return d;
  if (d !== undefined) return null;
  return typeof tx.Amount === "string" ? tx.Amount : null;
}

/** Tag de destination (et d'origine) en clair, pour la réquisition. */
export function xrpTagNote(tx: { DestinationTag?: number; SourceTag?: number }): string | undefined {
  const parts = [
    tx.DestinationTag !== undefined ? `Tag de destination : ${tx.DestinationTag}` : null,
    tx.SourceTag !== undefined ? `tag d'origine : ${tx.SourceTag}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

export function parseXrpPayment(
  entry: { tx: z.infer<typeof txSchema>; meta: z.infer<typeof metaSchema> | string },
  address: string,
  explorerBase: string,
): Transfer | null {
  const { tx } = entry;
  if (tx.TransactionType !== "Payment" || !tx.Destination) return null;
  const meta = typeof entry.meta === "string" ? null : entry.meta;
  const drops = deliveredDrops(tx, meta);
  if (drops === null) return null; // jeton émis (IOU) : non pris en charge
  const out = tx.Account === address;
  const inn = tx.Destination === address;
  if (!out && !inn) return null;
  const note = xrpTagNote(tx);
  return {
    chain: "xrp",
    txid: tx.hash.toUpperCase(),
    time: isoOf(tx.date),
    blockHeight: tx.ledger_index ?? null,
    status: meta && meta.TransactionResult !== "tesSUCCESS" ? "failed" : "confirmed",
    direction: out && inn ? "self" : out ? "out" : "in",
    asset: "XRP",
    contract: null,
    raw: drops,
    decimals: 6,
    counterparties: out && inn ? [] : [out ? tx.Destination : tx.Account],
    explorerUrl: `${explorerBase}/transactions/${tx.hash.toUpperCase()}`,
    ...(note ? { note } : {}),
  };
}

export class XrplProvider implements ChainProvider {
  readonly id = "xrpl";
  readonly chain = "xrp" as const;
  readonly assets: AssetOption[] = [{ id: "native", label: "XRP", contract: null, decimals: 6 }];

  constructor(
    private readonly rpcBase: string,
    private readonly explorerBase: string,
    readonly sourceName = "Nœud public XRP Ledger",
  ) {}

  private rpc(http: HttpGetter, address: string, ttlSeconds: number, method: string, params: Record<string, unknown>) {
    return http.getJson(this.rpcBase, {
      ttlSeconds,
      address,
      body: { method, params: [{ ...params, api_version: 1 }] },
    });
  }

  private async accountTx(
    address: string,
    http: HttpGetter,
    opts: { limit: number; forward?: boolean; marker?: { ledger: number; seq: number } },
    ttl: number,
  ) {
    const data = await this.rpc(http, address, ttl, "account_tx", {
      account: address,
      limit: opts.limit,
      forward: opts.forward ?? false,
      ...(opts.marker ? { marker: opts.marker } : {}),
    });
    const err = rpcError.safeParse(data);
    if (err.success) {
      if (err.data.result.error === "actNotFound") return { transactions: [], marker: undefined };
      throw new UpstreamError(this.sourceName, null, err.data.result.error);
    }
    return parse(accountTxSchema, data, this.sourceName).result;
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const info = await this.rpc(http, address, 120, "account_info", { account: address, ledger_index: "validated" });
    const err = rpcError.safeParse(info);
    let balance = "0";
    let note: string | null = null;
    if (err.success) {
      if (err.data.result.error !== "actNotFound")
        throw new UpstreamError(this.sourceName, null, err.data.result.error);
      note = "Compte non activé sur le XRP Ledger : il n'a jamais reçu le dépôt minimal en XRP (ou a été supprimé).";
    } else {
      balance = parse(accountInfoSchema, info, this.sourceName).result.account_data.Balance;
    }
    const [latest, oldest] = err.success
      ? [null, null]
      : await Promise.all([
          this.accountTx(address, http, { limit: 1 }, 120),
          this.accountTx(address, http, { limit: 1, forward: true }, 86400),
        ]);
    return {
      chain: "xrp",
      address,
      balances: [{ asset: "XRP", contract: null, raw: balance, decimals: 6 }],
      txCount: null,
      tokenTransferCount: null,
      firstSeen: isoOf(oldest?.transactions[0]?.tx.date),
      lastSeen: isoOf(latest?.transactions[0]?.tx.date),
      firstSeenNote: note,
      isContract: null,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/accounts/${address}`,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    let marker: { ledger: number; seq: number } | undefined;
    if (opts.cursor !== null) {
      const m = /^(\d{1,12}):(\d{1,9})$/.exec(opts.cursor);
      if (!m) throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
      marker = { ledger: Number(m[1]), seq: Number(m[2]) };
    }
    const r = await this.accountTx(address, http, { limit: 40, marker }, marker ? 86400 : 120);
    const items = r.transactions
      .map((e) => parseXrpPayment(e, address, this.explorerBase))
      .filter((t): t is Transfer => t !== null);
    return { items, nextCursor: r.marker ? `${r.marker.ledger}:${r.marker.seq}` : null };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const hash = txid.toUpperCase();
    const data = await this.rpc(http, `tx:${hash}`, 300, "tx", { transaction: hash, binary: false });
    const err = rpcError.safeParse(data);
    if (err.success) {
      if (
        err.data.result.error === "txnNotFound" ||
        err.data.result.error === "notImpl" ||
        err.data.result.error === "invalidParams"
      )
        return null;
      throw new UpstreamError(this.sourceName, null, err.data.result.error);
    }
    const r = parse(txResultSchema, data, this.sourceName).result;
    const meta = r.meta ?? null;
    const movements: Movement[] = [];
    const drops = r.TransactionType === "Payment" ? deliveredDrops(r, meta) : null;
    if (drops !== null)
      movements.push({
        from: r.Account,
        to: r.Destination ?? null,
        asset: "XRP",
        contract: null,
        raw: drops,
        decimals: 6,
      });
    const note = xrpTagNote(r);
    return {
      chain: "xrp",
      txid: hash,
      time: isoOf(r.date),
      blockHeight: r.ledger_index ?? null,
      status: !r.validated ? "pending" : meta && meta.TransactionResult !== "tesSUCCESS" ? "failed" : "confirmed",
      fee: { asset: "XRP", contract: null, raw: r.Fee, decimals: 6 },
      explorerUrl: `${this.explorerBase}/transactions/${hash}`,
      movements,
      truncated: drops === null && r.TransactionType === "Payment",
      ...(note ? { note } : {}),
    };
  }
}
