import { base64 } from "@scure/base";
import { bytesToHex } from "@noble/hashes/utils.js";
import { z } from "zod";
import { tonFromRaw } from "@/lib/chains/formats";
import { UpstreamError, UpstreamNotFoundError } from "@/lib/http/errors";
import type {
  AddressSummary,
  AssetAmount,
  AssetOption,
  ChainProvider,
  HttpGetter,
  Movement,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/**
 * TON via toncenter.com (API v3, sans clé : 1 requête par seconde ; une clé gratuite, obtenue
 * auprès du robot Telegram de toncenter, relève la limite). L'outil garde une seule forme d'adresse :
 * la forme lisible « EQ… » (les formes « UQ… » et « 0:… » désignent le même compte).
 * Les commentaires joints aux paiements sont affichés : les plateformes s'en servent souvent
 * pour reconnaître le client qui dépose (comme le tag de destination sur XRP).
 */

/** USDT émis par Tether sur TON (contrat « maître » vérifié : métadonnées publiées sur tether.to). */
export const TON_USDT = "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs";
/** Messages techniques sans valeur pour l'enquête : notification de jeton, rendu de frais. */
const TECH_OPCODES = new Set(["0x7362d09c", "0xd53276db", "0x0f8a7ea5", "0x178d4519"]);

const friendly = (raw: string | null | undefined) => (raw ? (tonFromRaw(raw) ?? raw) : null);
const hexHash = (b64: string) => {
  try {
    return bytesToHex(base64.decode(b64));
  } catch {
    return b64;
  }
};
const iso = (s: number | string | undefined | null) => (s ? new Date(Number(s) * 1000).toISOString() : null);

const decoded = z
  .object({ "@type": z.string().optional(), comment: z.string().optional(), text: z.string().optional() })
  .passthrough()
  .nullable()
  .optional();
const msg = z
  .object({
    source: z.string().nullable().optional(),
    destination: z.string().nullable().optional(),
    value: z.string().nullable().optional(),
    opcode: z.string().nullable().optional(),
    message_content: z.object({ decoded }).passthrough().nullable().optional(),
  })
  .passthrough();

const txSchema = z
  .object({
    account: z.string(),
    hash: z.string(),
    now: z.number(),
    mc_block_seqno: z.number().nullable().optional(),
    total_fees: z.string().optional(),
    description: z.object({ aborted: z.boolean().optional() }).passthrough().optional(),
    in_msg: msg.nullable().optional(),
    out_msgs: z.array(msg),
  })
  .passthrough();
const txsSchema = z.object({ transactions: z.array(txSchema) }).passthrough();

const jettonTransfer = z
  .object({
    source: z.string().nullable(),
    destination: z.string().nullable(),
    amount: z.string(),
    jetton_master: z.string(),
    transaction_hash: z.string(),
    transaction_now: z.number(),
    transaction_aborted: z.boolean().optional(),
    decoded_forward_payload: decoded,
  })
  .passthrough();
const jettonTransfersSchema = z.object({ jetton_transfers: z.array(jettonTransfer) }).passthrough();

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  return r.data;
}

const commentOf = (m: z.infer<typeof msg> | null | undefined) => {
  const d = m?.message_content?.decoded;
  const c = d?.comment ?? d?.text;
  return c && c.trim() ? `Commentaire : « ${c.trim().slice(0, 120)} »` : undefined;
};

/** Une transaction TON vue depuis le compte consulté : paiement en TON reçu ou envoyé (null sinon). */
export function parseTonTx(t: z.infer<typeof txSchema>, address: string, explorerBase: string): Transfer | null {
  const txid = hexHash(t.hash);
  const base = {
    chain: "ton" as const,
    txid,
    time: iso(t.now),
    blockHeight: t.mc_block_seqno ?? null,
    asset: "TON",
    contract: null,
    decimals: 9,
    explorerUrl: `${explorerBase}/transaction/${txid}`,
  };
  const outs = t.out_msgs.filter(
    (o) => o.destination && BigInt(o.value ?? "0") > BigInt(0) && !TECH_OPCODES.has(o.opcode ?? ""),
  );
  if (outs.length) {
    const raw = outs.reduce((a, o) => a + BigInt(o.value ?? "0"), BigInt(0));
    const to = [...new Set(outs.map((o) => friendly(o.destination)!))];
    const note = outs.map(commentOf).find(Boolean);
    return {
      ...base,
      status: t.description?.aborted ? "failed" : "confirmed",
      direction: to.every((a) => a === address) ? "self" : "out",
      raw: raw.toString(),
      counterparties: to.filter((a) => a !== address),
      ...(note ? { note } : {}),
    };
  }
  const im = t.in_msg;
  if (im?.source && BigInt(im.value ?? "0") > BigInt(0) && !TECH_OPCODES.has(im.opcode ?? "")) {
    const note = commentOf(im);
    return {
      ...base,
      status: "confirmed",
      direction: "in",
      raw: im.value!,
      counterparties: [friendly(im.source)!],
      ...(note ? { note } : {}),
    };
  }
  return null;
}

export class ToncenterProvider implements ChainProvider {
  readonly id = "toncenter";
  readonly chain = "ton" as const;
  readonly assets: AssetOption[] = [
    { id: "native", label: "TON", contract: null, decimals: 9 },
    { id: "USDT", label: "USDT (TON)", contract: TON_USDT, decimals: 6 },
  ];

  constructor(
    private readonly apiBase: string,
    private readonly explorerBase: string,
    readonly sourceName = "toncenter.com",
  ) {}

  private get(http: HttpGetter, path: string, params: Record<string, string>, address: string, ttlSeconds: number) {
    const u = new URL(`${this.apiBase}${path}`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    return http.getJson(u.toString(), { ttlSeconds, address });
  }

  private async txs(address: string, http: HttpGetter, params: Record<string, string>, ttl: number) {
    return parse(
      txsSchema,
      await this.get(http, "/transactions", { account: address, ...params }, address, ttl),
      this.sourceName,
    ).transactions;
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    let balance = "0";
    let note: string | null = null;
    try {
      const a = z
        .object({ balance: z.string(), status: z.string().optional() })
        .passthrough()
        .safeParse(await this.get(http, "/account", { address }, address, 120));
      if (a.success) balance = a.data.balance;
    } catch (e) {
      if (!(e instanceof UpstreamNotFoundError)) throw e;
      note = "Compte jamais utilisé sur TON.";
    }
    const jw = z
      .object({ jetton_wallets: z.array(z.object({ balance: z.string() }).passthrough()) })
      .passthrough()
      .safeParse(
        await this.get(
          http,
          "/jetton/wallets",
          { owner_address: address, jetton_address: TON_USDT, limit: "1" },
          address,
          120,
        ),
      );
    const usdt = jw.success ? (jw.data.jetton_wallets[0]?.balance ?? "0") : "0";
    const [latest] = await this.txs(address, http, { limit: "1", sort: "desc" }, 120);
    const [oldest] = latest ? await this.txs(address, http, { limit: "1", sort: "asc" }, 86400) : [];
    const balances: AssetAmount[] = [
      { asset: "TON", contract: null, raw: balance, decimals: 9 },
      { asset: "USDT", contract: TON_USDT, raw: usdt, decimals: 6 },
    ];
    return {
      chain: "ton",
      address,
      balances,
      txCount: null,
      tokenTransferCount: null,
      firstSeen: iso(oldest?.now),
      lastSeen: iso(latest?.now),
      firstSeenNote: note,
      isContract: null,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/${address}`,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    if (opts.cursor !== null && !/^\d{1,6}$/.test(opts.cursor))
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    const offset = Number(opts.cursor ?? "0");
    const limit = 40;
    const ttl = offset ? 3600 : 120;
    if (opts.asset === "USDT") {
      const data = await this.get(
        http,
        "/jetton/transfers",
        { owner_address: address, jetton_master: TON_USDT, limit: String(limit), offset: String(offset), sort: "desc" },
        address,
        ttl,
      );
      const rows = parse(jettonTransfersSchema, data, this.sourceName).jetton_transfers;
      const items: Transfer[] = rows.map((r) => {
        const from = friendly(r.source);
        const to = friendly(r.destination);
        const out = from === address;
        const txid = hexHash(r.transaction_hash);
        const c = r.decoded_forward_payload?.comment ?? r.decoded_forward_payload?.text;
        return {
          chain: "ton",
          txid,
          time: iso(r.transaction_now),
          blockHeight: null,
          status: r.transaction_aborted ? "failed" : "confirmed",
          direction: out && to === address ? "self" : out ? "out" : "in",
          asset: "USDT",
          contract: TON_USDT,
          raw: r.amount,
          decimals: 6,
          counterparties: [out ? to : from].filter((x): x is string => !!x && x !== address),
          explorerUrl: `${this.explorerBase}/transaction/${txid}`,
          ...(c && c.trim() ? { note: `Commentaire : « ${c.trim().slice(0, 120)} »` } : {}),
        };
      });
      return { items, nextCursor: rows.length === limit ? String(offset + limit) : null };
    }
    const txs = await this.txs(address, http, { limit: String(limit), offset: String(offset), sort: "desc" }, ttl);
    const items = txs.map((t) => parseTonTx(t, address, this.explorerBase)).filter((t): t is Transfer => t !== null);
    return { items, nextCursor: txs.length === limit ? String(offset + limit) : null };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const hex = /^[0-9a-fA-F]{64}$/.test(txid) ? txid.toLowerCase() : hexHash(txid);
    const data = await this.get(http, "/transactions", { hash: hex, limit: "1" }, `tx:${hex}`, 300);
    const [t] = parse(txsSchema, data, this.sourceName).transactions;
    if (!t) return null;
    const account = friendly(t.account)!;
    const movements: Movement[] = [];
    const im = t.in_msg;
    if (im?.source && BigInt(im.value ?? "0") > BigInt(0))
      movements.push({
        from: friendly(im.source),
        to: account,
        asset: "TON",
        contract: null,
        raw: im.value!,
        decimals: 9,
      });
    for (const o of t.out_msgs) {
      if (o.destination && BigInt(o.value ?? "0") > BigInt(0))
        movements.push({
          from: account,
          to: friendly(o.destination),
          asset: "TON",
          contract: null,
          raw: o.value!,
          decimals: 9,
        });
    }
    const note = commentOf(im) ?? t.out_msgs.map(commentOf).find(Boolean);
    return {
      chain: "ton",
      txid: hexHash(t.hash),
      time: iso(t.now),
      blockHeight: t.mc_block_seqno ?? null,
      status: t.description?.aborted ? "failed" : "confirmed",
      fee: t.total_fees ? { asset: "TON", contract: null, raw: t.total_fees, decimals: 9 } : null,
      explorerUrl: `${this.explorerBase}/transaction/${hexHash(t.hash)}`,
      movements,
      truncated: false,
      ...(note ? { note } : {}),
    };
  }
}
