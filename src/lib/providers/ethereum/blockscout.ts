import { z } from "zod";
import { type EvmChain, NATIVE_ASSET } from "@/lib/chains/types";
import { UpstreamError, UpstreamNotFoundError } from "@/lib/http/errors";
import type {
  AddressSummary,
  AssetAmount,
  AssetOption,
  ChainActivity,
  ChainProvider,
  Movement,
  HttpGetter,
  ProviderTag,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

export const ETH_TOKENS = {
  USDT: { contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
  USDC: { contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
} as const;

type Tokens = Record<"USDT" | "USDC", { contract: string; decimals: number }>;

/** Jetons stables officiels par réseau (contrats publiés par Tether et Circle). */
export const EVM_TOKENS: Record<EvmChain, Tokens> = {
  ethereum: ETH_TOKENS,
  base: {
    USDT: { contract: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2", decimals: 6 },
    USDC: { contract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
  },
  arbitrum: {
    USDT: { contract: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    USDC: { contract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
  },
  // Optimism : USDC émis par Circle ; USDT « ponté » par le pont officiel d'Optimism (le plus utilisé, vérifié sur explorer.optimism.io).
  optimism: {
    USDT: { contract: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    USDC: { contract: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
  },
  // Avalanche C-Chain : USDT (Tether) et USDC (Circle) émis directement sur le réseau.
  avalanche: {
    USDT: { contract: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7", decimals: 6 },
    USDC: { contract: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", decimals: 6 },
  },
  polygon: {
    USDT: { contract: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    USDC: { contract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
  },
  // Sur BNB Chain, USDT et USDC sont des jetons « Binance-Peg » à 18 décimales (vérifié sur le nœud public).
  bsc: {
    USDT: { contract: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
    USDC: { contract: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
  },
};

/* ---------- Schémas (API REST v2 de Blockscout) ---------- */

const addrRef = z
  .object({
    hash: z.string(),
    name: z.string().nullable().optional(),
    public_tags: z
      .array(z.object({ display_name: z.string() }).passthrough())
      .nullable()
      .optional(),
    metadata: z
      .object({ tags: z.array(z.object({ name: z.string(), tagType: z.string().optional() }).passthrough()) })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough()
  .nullable()
  .optional();

type CpTags = NonNullable<TransferPage["counterpartyTags"]>;

/** Étiquette générique (« Exchange », « Bridge »…) → catégorie où le suivi s'arrête ; les autres sont ignorées. */
function tagCategory(generic: string): CpTags[string][number]["category"] | null {
  const g = generic.trim().toLowerCase();
  if (/^(cex|exchange|centralized exchange|centralised exchange)$/.test(g)) return "plateforme";
  if (/\b(dex|decentralized exchange|decentralised exchange)\b/.test(g)) return "echange";
  if (/\bbridge\b/.test(g)) return "pont";
  if (/\b(mixer|mixing)\b/.test(g)) return "melangeur";
  return null;
}

/** Étiquettes classées d'une contrepartie : le nom (« MEXC 21 ») et la catégorie déduite des étiquettes génériques. */
function refTags(ref: z.infer<typeof addrRef>): CpTags[string] {
  if (!ref) return [];
  const tags = ref.metadata?.tags ?? [];
  const generics = [
    ...tags.filter((t) => t.tagType === "generic").map((t) => t.name),
    ...(ref.public_tags ?? []).map((t) => t.display_name),
  ];
  const category = generics.map(tagCategory).find((c) => c !== null) ?? null;
  if (!category) return [];
  const name = tags.find((t) => t.tagType === "name")?.name ?? ref.name ?? generics[0];
  return [{ label: name, category }];
}

function collectTags(into: CpTags, ref: z.infer<typeof addrRef>, counterparty: string | null) {
  if (!ref || !counterparty || into[counterparty]) return;
  const t = refTags(ref);
  if (t.length) into[counterparty] = t;
}

export const bsAddressSchema = z
  .object({
    hash: z.string(),
    coin_balance: z.string().nullable(),
    is_contract: z.boolean().nullable().optional(),
    has_token_transfers: z.boolean().nullable().optional(),
    name: z.string().nullable().optional(),
    ens_domain_name: z.string().nullable().optional(),
    public_tags: z
      .array(z.object({ display_name: z.string() }).passthrough())
      .nullable()
      .optional(),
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

const tokenTransferItem = bsTokenTransferPageSchema.shape.items.element;

export const bsTxSchema = bsTxPageSchema.shape.items.element.extend({
  fee: z.object({ value: z.string().nullable() }).passthrough().nullable().optional(),
  token_transfers: z
    .array(tokenTransferItem.omit({ transaction_hash: true, timestamp: true, block_number: true }).passthrough())
    .nullable()
    .optional(),
  token_transfers_overflow: z.boolean().nullable().optional(),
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
  const r = z
    .record(z.string().regex(/^[a-z_]{1,40}$/), z.union([z.string().max(1000), z.number(), z.null()]))
    .safeParse(obj);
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

export function parseBsTxPage(
  data: unknown,
  address: string,
  explorerBase: string,
  source: string,
  chain: EvmChain = "ethereum",
): TransferPage {
  const p = parse(bsTxPageSchema, data, source);
  const counterpartyTags: CpTags = {};
  const items: Transfer[] = p.items.map((t) => {
    const from = t.from?.hash ?? null;
    const to = t.to?.hash ?? t.created_contract?.hash ?? null;
    const dir = direction(from, to, address);
    if (dir === "out") collectTags(counterpartyTags, t.to, to);
    else if (dir === "in") collectTags(counterpartyTags, t.from, from);
    const failed =
      t.status === "error" ||
      (t.result !== undefined && t.result !== null && t.result !== "success" && t.result !== "pending");
    return {
      chain,
      txid: t.hash,
      time: toIso(t.timestamp),
      blockHeight: t.block_number,
      status: t.block_number === null ? "pending" : failed ? "failed" : "confirmed",
      direction: dir,
      asset: NATIVE_ASSET[chain].symbol,
      contract: null,
      raw: t.value,
      decimals: 18,
      counterparties: [dir === "out" ? to : from].filter((x): x is string => !!x),
      explorerUrl: `${explorerBase}/tx/${t.hash}`,
    };
  });
  return { items, nextCursor: encodeCursor(p.next_page_params), counterpartyTags };
}

export function parseBsTokenTransferPage(
  data: unknown,
  address: string,
  explorerBase: string,
  source: string,
  chain: EvmChain = "ethereum",
): TransferPage {
  const p = parse(bsTokenTransferPageSchema, data, source);
  const counterpartyTags: CpTags = {};
  const items: Transfer[] = p.items.map((t) => {
    const from = t.from?.hash ?? null;
    const to = t.to?.hash ?? null;
    const dir = direction(from, to, address);
    if (dir === "out") collectTags(counterpartyTags, t.to, to);
    else if (dir === "in") collectTags(counterpartyTags, t.from, from);
    const decimals = Number(t.total?.decimals ?? t.token.decimals ?? "0");
    return {
      chain,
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
  return { items, nextCursor: encodeCursor(p.next_page_params), counterpartyTags };
}

export function parseBsTags(
  data: unknown,
  source: string,
): { tags: ProviderTag[]; isContract: boolean | null; balance: string; hasTokenTransfers: boolean } {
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
    hasTokenTransfers: a.has_token_transfers === true,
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
  readonly assets: AssetOption[];
  private readonly tokens: Tokens;

  constructor(
    private readonly apiBase: string,
    private readonly explorerBase: string,
    private readonly apiKey: string | null,
    readonly sourceName = "Blockscout",
    readonly chain: EvmChain = "ethereum",
  ) {
    this.tokens = EVM_TOKENS[chain];
    this.assets = [
      { id: "native", label: NATIVE_ASSET[chain].symbol, contract: null, decimals: 18 },
      { id: "USDT", label: "USDT (ERC-20)", contract: this.tokens.USDT.contract, decimals: 6 },
      { id: "USDC", label: "USDC (ERC-20)", contract: this.tokens.USDC.contract, decimals: 6 },
      { id: "ERC20", label: "Tous les jetons ERC-20", contract: null, decimals: null },
    ];
  }

  private url(path: string, params: Record<string, string> = {}) {
    const u = new URL(`${this.apiBase}${path}`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (this.apiKey) u.searchParams.set("apikey", this.apiKey);
    return u.toString();
  }

  private async tokenBalances(address: string, http: HttpGetter): Promise<AssetAmount[]> {
    const out: AssetAmount[] = [];
    for (const [symbol, t] of Object.entries(this.tokens)) {
      const raw = parseLegacyBalance(
        await http.getJson(
          this.url("/api", { module: "account", action: "tokenbalance", contractaddress: t.contract, address }),
          { ttlSeconds: 120, address },
        ),
        this.sourceName,
      );
      out.push({ asset: symbol, contract: t.contract, raw, decimals: t.decimals });
    }
    return out;
  }

  async getActivity(address: string, http: HttpGetter): Promise<ChainActivity> {
    let balance = "0";
    let txCount: number | null = 0;
    let hasTokenTransfers = false;
    try {
      const info = parseBsTags(
        await http.getJson(this.url(`/api/v2/addresses/${address}`), { ttlSeconds: 120, address }),
        this.sourceName,
      );
      balance = info.balance;
      hasTokenTransfers = info.hasTokenTransfers;
      const c = parse(
        bsCountersSchema,
        await http.getJson(this.url(`/api/v2/addresses/${address}/counters`), { ttlSeconds: 120, address }),
        this.sourceName,
      );
      txCount = Number(c.transactions_count) + Number(c.token_transfers_count);
    } catch (e) {
      // Adresse jamais utilisée sur ce réseau : Blockscout répond 404.
      if (!(e instanceof UpstreamNotFoundError)) throw e;
    }
    // Compteurs parfois en retard (0) alors que l'adresse a déjà reçu des jetons : nombre « non communiqué ».
    if (txCount === 0 && hasTokenTransfers) txCount = null;
    const balances = [
      { asset: NATIVE_ASSET[this.chain].symbol, contract: null, raw: balance, decimals: 18 },
      ...(await this.tokenBalances(address, http)),
    ];
    return { active: txCount !== 0 || balances.some((b) => b.raw !== "0"), balances, txCount };
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const o = { address };
    let info: ReturnType<typeof parseBsTags> = { tags: [], isContract: null, balance: "0", hasTokenTransfers: false };
    let txCount: number | null = 0;
    let tokenTransferCount: number | null = 0;
    try {
      info = parseBsTags(
        await http.getJson(this.url(`/api/v2/addresses/${address}`), { ttlSeconds: 120, ...o }),
        this.sourceName,
      );
      const c = parse(
        bsCountersSchema,
        await http.getJson(this.url(`/api/v2/addresses/${address}/counters`), { ttlSeconds: 120, ...o }),
        this.sourceName,
      );
      txCount = Number(c.transactions_count);
      tokenTransferCount = Number(c.token_transfers_count);
    } catch (e) {
      // Adresse jamais utilisée : Blockscout répond 404. Ce n'est pas une erreur.
      if (!(e instanceof UpstreamNotFoundError)) throw e;
    }

    const balances: AssetAmount[] = [
      { asset: NATIVE_ASSET[this.chain].symbol, contract: null, raw: info.balance, decimals: 18 },
      ...(await this.tokenBalances(address, http)),
    ];

    let firstSeen: string | null = null;
    let lastSeen: string | null = null;
    // Les compteurs de Blockscout peuvent être en retard (0) : on vérifie aussi par la première opération connue.
    const countersSilent = txCount === 0 && tokenTransferCount === 0;
    if (!countersSilent || info.hasTokenTransfers || info.balance !== "0" || balances.some((b) => b.raw !== "0")) {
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
      lastSeen =
        [txs.items[0]?.time, tts.items[0]?.time]
          .filter((x): x is string => !!x)
          .sort()
          .at(-1) ?? null;
      if (countersSilent && (firstSeen || lastSeen)) {
        txCount = null;
        tokenTransferCount = null;
      }
    }

    return {
      chain: this.chain,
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

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    let data: unknown;
    try {
      data = await http.getJson(this.url(`/api/v2/transactions/${txid}`), { ttlSeconds: 300, address: `tx:${txid}` });
    } catch (e) {
      if (e instanceof UpstreamNotFoundError || (e instanceof UpstreamError && e.upstreamStatus === 422)) return null;
      throw e;
    }
    const t = parse(bsTxSchema, data, this.sourceName);
    const native = NATIVE_ASSET[this.chain];
    const movements: Movement[] = [];
    if (t.value !== "0")
      movements.push({
        from: t.from?.hash ?? null,
        to: t.to?.hash ?? t.created_contract?.hash ?? null,
        asset: native.symbol,
        contract: null,
        raw: t.value,
        decimals: 18,
      });
    for (const tt of t.token_transfers ?? []) {
      if (tt.total?.value === null || tt.total?.value === undefined) continue; // NFT ou montant absent
      const decimals = Number(tt.total.decimals ?? tt.token.decimals ?? "0");
      movements.push({
        from: tt.from?.hash ?? null,
        to: tt.to?.hash ?? null,
        asset: tt.token.symbol ?? "jeton inconnu",
        contract: tt.token.address_hash,
        raw: tt.total.value,
        decimals: Number.isInteger(decimals) ? decimals : 0,
      });
    }
    const failed =
      t.status === "error" ||
      (t.result !== undefined && t.result !== null && t.result !== "success" && t.result !== "pending");
    return {
      chain: this.chain,
      txid: t.hash,
      time: toIso(t.timestamp),
      blockHeight: t.block_number,
      status: t.block_number === null ? "pending" : failed ? "failed" : "confirmed",
      fee: t.fee?.value ? { asset: native.symbol, contract: null, raw: t.fee.value, decimals: 18 } : null,
      explorerUrl: `${this.explorerBase}/tx/${t.hash}`,
      movements,
      truncated: !!t.token_transfers_overflow,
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
        const data = await http.getJson(this.url(`/api/v2/addresses/${address}/transactions`, params), {
          ttlSeconds,
          address,
        });
        return parseBsTxPage(data, address, this.explorerBase, this.sourceName, this.chain);
      }
      const q: Record<string, string> = { ...params, type: "ERC-20" };
      if (asset.contract) q.token = asset.contract;
      const data = await http.getJson(this.url(`/api/v2/addresses/${address}/token-transfers`, q), {
        ttlSeconds,
        address,
      });
      return parseBsTokenTransferPage(data, address, this.explorerBase, this.sourceName, this.chain);
    } catch (e) {
      if (e instanceof UpstreamNotFoundError) return { items: [], nextCursor: null };
      throw e;
    }
  }
}
