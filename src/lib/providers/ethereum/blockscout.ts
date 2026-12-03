import { z } from "zod";
import { DECIMALS } from "@/lib/amounts";
import { UpstreamError, UpstreamNotFoundError } from "@/lib/http/errors";
import type {
  AddressSummary,
  AssetAmount,
  AssetOption,
  ChainProvider,
  HttpGetter,
  ProviderTag,
  Transfer,
  TransferPage,
} from "../types";

export const ETH_TOKENS = {
  USDT: { contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
  USDC: { contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
} as const;

/* ---------- Schémas (API REST v2 de Blockscout) ---------- */

const addrRef = z
  .object({ hash: z.string(), name: z.string().nullable().optional() })
  .passthrough()
  .nullable()
  .optional();

export const bsAddressSchema = z
  .object({
    hash: z.string(),
    coin_balance: z.string().nullable(),
    is_contract: z.boolean().nullable().optional(),
    name: z.string().nullable().optional(),
    ens_domain_name: z.string().nullable().optional(),
    public_tags: z.array(z.object({ display_name: z.string() }).passthrough()).nullable().optional(),
    metadata: z
      .object({ tags: z.array(z.object({ name: z.string(), tagType: z.string().optional() }).passthrough()) })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

export const bsCountersSchema = z.object({
  transactions_count: z.string(),
  token_transfers_count: z.string(),
});

const pageParams = z.record(z.string(), z.union([z.string(), z.number(), z.null()])).nullable();

export const bsTxPageSchema = z.object({
  items: z.array(
    z
      .object({
        hash: z.string(),
        from: addrRef,
        to: addrRef,
        created_contract: addrRef,
        value: z.string(),
        timestamp: z.string().nullable(),
        block_number: z.number().nullable(),
        status: z.string().nullable().optional(),
        result: z.string().nullable().optional(),
      })
      .passthrough(),
  ),
  next_page_params: pageParams,
});

export const bsTokenTransferPageSchema = z.object({
  items: z.array(
    z
      .object({
        transaction_hash: z.string(),
        from: addrRef,
        to: addrRef,
        timestamp: z.string().nullable(),
        block_number: z.number().nullable(),
        total: z.object({ value: z.string().nullable(), decimals: z.string().nullable() }).passthrough().nullable(),
        token: z
          .object({ address_hash: z.string(), symbol: z.string().nullable(), decimals: z.string().nullable() })
          .passthrough(),
      })
      .passthrough(),
  ),
  next_page_params: pageParams,
});

/** Réponses de l'API « compatible Etherscan » de Blockscout (module=account). */
const legacyListSchema = z.object({
  status: z.string(),
  message: z.string(),
  result: z.union([z.array(z.object({ timeStamp: z.string() }).passthrough()), z.string(), z.null()]),
});
const legacyBalanceSchema = z.object({ status: z.string(), result: z.string().nullable() });

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  return r.data;
}

/* ---------- Curseur de pagination (paramètres opaques de Blockscout) ---------- */

export function encodeCursor(params: Record<string, string | number | null> | null): string | null {
  if (!params) return null;
  return Buffer.from(JSON.stringify(params)).toString("base64url");
}

export function decodeCursor(cursor: string): Record<string, string> {
  let obj: unknown;
  try {
    obj = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    throw new UpstreamError("blockscout", null, "curseur de pagination invalide");
  }
  const r = z.record(z.string().regex(/^[a-z_]{1,40}$/), z.union([z.string().max(100), z.number(), z.null()])).safeParse(obj);
  if (!r.success) throw new UpstreamError("blockscout", null, "curseur de pagination invalide");
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.data)) if (v !== null) out[k] = String(v);
  return out;
}

/* ---------- Parseurs purs ---------- */

const same = (a: string | null | undefined, b: string) => !!a && a.toLowerCase() === b.toLowerCase();

function direction(from: string | null, to: string | null, address: string): Transfer["direction"] {
  const isFrom = same(from, address);
  const isTo = same(to, address);
  if (isFrom && isTo) return "self";
  return isFrom ? "out" : "in";
}

function toIso(ts: string | null): string | null {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function parseBsTxPage(data: unknown, address: string, explorerBase: string, source: string): TransferPage {
  const p = parse(bsTxPageSchema, data, source);
  const items: Transfer[] = p.items.map((t) => {
    const from = t.from?.hash ?? null;
    const to = t.to?.hash ?? t.created_contract?.hash ?? null;
    const dir = direction(from, to, address);
    const failed = t.status === "error" || (t.result !== undefined && t.result !== null && t.result !== "success" && t.result !== "pending");
    return {
      chain: "ethereum",
      txid: t.hash,
      time: toIso(t.timestamp),
      blockHeight: t.block_number,
      status: t.block_number === null ? "pending" : failed ? "failed" : "confirmed",
      direction: dir,
      asset: "ETH",
      contract: null,
      raw: t.value,
      decimals: DECIMALS.ETH,
      counterparties: [dir === "out" ? to : from].filter((x): x is string => !!x),
      explorerUrl: `${explorerBase}/tx/${t.hash}`,
    };
  });
  return { items, nextCursor: encodeCursor(p.next_page_params) };
}

export function parseBsTokenTransferPage(data: unknown, address: string, explorerBase: string, source: string): TransferPage {
  const p = parse(bsTokenTransferPageSchema, data, source);
  const items: Transfer[] = p.items.map((t) => {
    const from = t.from?.hash ?? null;
    const to = t.to?.hash ?? null;
    const dir = direction(from, to, address);
    const decimals = Number(t.total?.decimals ?? t.token.decimals ?? "0");
    return {
      chain: "ethereum",
      txid: t.transaction_hash,
      time: toIso(t.timestamp),
      blockHeight: t.block_number,
      status: t.block_number === null ? "pending" : "confirmed",
      direction: dir,
      asset: t.token.symbol ?? "jeton inconnu",
      contract: t.token.address_hash,
      raw: t.total?.value ?? "0",
      decimals: Number.isInteger(decimals) ? decimals : 0,
      counterparties: [dir === "out" ? to : from].filter((x): x is string => !!x),
      explorerUrl: `${explorerBase}/tx/${t.transaction_hash}`,
    };
  });
  return { items, nextCursor: encodeCursor(p.next_page_params) };
}

export function parseBsTags(data: unknown, source: string): { tags: ProviderTag[]; isContract: boolean | null; balance: string } {
  const a = parse(bsAddressSchema, data, source);
  const labels = new Set<string>();
  if (a.name) labels.add(a.name);
  if (a.ens_domain_name) labels.add(`ENS : ${a.ens_domain_name}`);
  for (const t of a.public_tags ?? []) labels.add(t.display_name);
  for (const t of a.metadata?.tags ?? []) labels.add(t.name);
  return {
    tags: [...labels].map((label) => ({ label, source: `${source} (métadonnées publiques)` })),
    isContract: a.is_contract ?? null,
    balance: a.coin_balance ?? "0",
  };
}

/** Plus ancien horodatage d'une réponse « txlist/tokentx » triée par ordre croissant. */
export function parseLegacyFirstTimestamp(data: unknown, source: string): string | null {
  const r = parse(legacyListSchema, data, source);
  if (!Array.isArray(r.result) || r.result.length === 0) return null;
  const s = Number(r.result[0].timeStamp);
  return Number.isFinite(s) && s > 0 ? new Date(s * 1000).toISOString() : null;
}

export function parseLegacyBalance(data: unknown, source: string): string {
  const r = parse(legacyBalanceSchema, data, source);
  return r.result && /^\d+$/.test(r.result) ? r.result : "0";
}

/* ---------- Fournisseur ---------- */

export class BlockscoutProvider implements ChainProvider {
  readonly id = "blockscout";
  readonly chain = "ethereum" as const;
  readonly assets: AssetOption[] = [
    { id: "native", label: "ETH", contract: null, decimals: DECIMALS.ETH },
    { id: "USDT", label: "USDT (ERC-20)", contract: ETH_TOKENS.USDT.contract, decimals: 6 },
    { id: "USDC", label: "USDC (ERC-20)", contract: ETH_TOKENS.USDC.contract, decimals: 6 },
    { id: "ERC20", label: "Tous les jetons ERC-20", contract: null, decimals: null },
  ];

  constructor(
    private readonly apiBase: string,
    private readonly explorerBase: string,
    private readonly apiKey: string | null,
    readonly sourceName = "Blockscout",
  ) {}

  private url(path: string, params: Record<string, string> = {}) {
    const u = new URL(`${this.apiBase}${path}`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (this.apiKey) u.searchParams.set("apikey", this.apiKey);
    return u.toString();
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const o = { address };
    let info: ReturnType<typeof parseBsTags> = { tags: [], isContract: null, balance: "0" };
    let txCount = 0;
    let tokenTransferCount = 0;
    try {
      info = parseBsTags(await http.getJson(this.url(`/api/v2/addresses/${address}`), { ttlSeconds: 120, ...o }), this.sourceName);
      const c = parse(bsCountersSchema, await http.getJson(this.url(`/api/v2/addresses/${address}/counters`), { ttlSeconds: 120, ...o }), this.sourceName);
      txCount = Number(c.transactions_count);
      tokenTransferCount = Number(c.token_transfers_count);
    } catch (e) {
      // Adresse jamais utilisée : Blockscout répond 404. Ce n'est pas une erreur.
      if (!(e instanceof UpstreamNotFoundError)) throw e;
    }

    const balances: AssetAmount[] = [{ asset: "ETH", contract: null, raw: info.balance, decimals: DECIMALS.ETH }];
    for (const [symbol, t] of Object.entries(ETH_TOKENS)) {
      const raw = parseLegacyBalance(
        await http.getJson(
          this.url("/api", { module: "account", action: "tokenbalance", contractaddress: t.contract, address }),
          { ttlSeconds: 120, ...o },
        ),
        this.sourceName,
      );
      balances.push({ asset: symbol, contract: t.contract, raw, decimals: t.decimals });
    }

    let firstSeen: string | null = null;
    let lastSeen: string | null = null;
    if (txCount + tokenTransferCount > 0) {
      const firsts = await Promise.all(
        ["txlist", "tokentx"].map(async (action) =>
          parseLegacyFirstTimestamp(
            await http.getJson(
              this.url("/api", { module: "account", action, address, sort: "asc", page: "1", offset: "1" }),
              { ttlSeconds: 86400, ...o },
            ),
            this.sourceName,
          ),
        ),
      );
      firstSeen = firsts.filter((x): x is string => !!x).sort()[0] ?? null;
      const [txs, tts] = await Promise.all([
        this.getTransfers(address, { asset: "native", cursor: null }, http),
        this.getTransfers(address, { asset: "ERC20", cursor: null }, http),
      ]);
      lastSeen = [txs.items[0]?.time, tts.items[0]?.time].filter((x): x is string => !!x).sort().at(-1) ?? null;
    }

    return {
      chain: "ethereum",
      address,
      balances,
      txCount,
      tokenTransferCount,
      firstSeen,
      lastSeen,
      firstSeenNote: null,
      isContract: info.isContract,
      providerTags: info.tags,
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    const asset = this.assets.find((a) => a.id === opts.asset);
    if (!asset) throw new UpstreamError(this.sourceName, null, `actif inconnu « ${opts.asset} »`);
    const params = opts.cursor ? decodeCursor(opts.cursor) : {};
    const ttlSeconds = opts.cursor ? 86400 : 120;
    try {
      if (asset.id === "native") {
        const data = await http.getJson(this.url(`/api/v2/addresses/${address}/transactions`, params), { ttlSeconds, address });
        return parseBsTxPage(data, address, this.explorerBase, this.sourceName);
      }
      const q: Record<string, string> = { ...params, type: "ERC-20" };
      if (asset.contract) q.token = asset.contract;
      const data = await http.getJson(this.url(`/api/v2/addresses/${address}/token-transfers`, q), { ttlSeconds, address });
      return parseBsTokenTransferPage(data, address, this.explorerBase, this.sourceName);
    } catch (e) {
      if (e instanceof UpstreamNotFoundError) return { items: [], nextCursor: null };
      throw e;
    }
  }
}
