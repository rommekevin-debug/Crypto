import { sha256 } from "@noble/hashes/sha2.js";
import { hexToBytes } from "@noble/hashes/utils.js";
import { createBase58check } from "@scure/base";
import { z } from "zod";
import { DECIMALS } from "@/lib/amounts";
import { UpstreamError } from "@/lib/http/errors";
import type { AddressSummary, AssetAmount, AssetOption, ChainProvider, HttpGetter, Transfer, TransferPage } from "../types";

/**
 * Tron via l'API publique TronGrid (v1). Clé gratuite facultative, envoyée dans l'en-tête
 * TRON-PRO-API-KEY (jamais dans l'URL, donc jamais dans le journal).
 */

export const TRON_USDT = { contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", decimals: 6 } as const;

const base58check = createBase58check(sha256);

/** Adresse Tron hexadécimale (41…) → forme lisible (T…). Renvoie l'entrée telle quelle si elle n'est pas reconnue. */
export function tronHexToBase58(hex: string): string {
  const h = hex.toLowerCase().replace(/^0x/, "");
  if (!/^41[0-9a-f]{40}$/.test(h)) return hex;
  return base58check.encode(hexToBytes(h));
}

/* ---------- Schémas ---------- */

const meta = z.object({ fingerprint: z.string().optional() }).passthrough().optional();

export const tgAccountSchema = z.object({
  success: z.boolean(),
  data: z.array(
    z
      .object({
        address: z.string(),
        balance: z.number().optional(),
        create_time: z.number().optional(),
        type: z.string().optional(),
        trc20: z.array(z.record(z.string(), z.string())).optional(),
      })
      .passthrough(),
  ),
});

const contractSchema = z
  .object({
    type: z.string(),
    parameter: z.object({
      value: z
        .object({
          owner_address: z.string().optional(),
          to_address: z.string().optional(),
          contract_address: z.string().optional(),
          amount: z.number().optional(),
          call_value: z.number().optional(),
        })
        .passthrough(),
    }),
  })
  .passthrough();

export const tgTxPageSchema = z.object({
  success: z.boolean(),
  data: z.array(
    z
      .object({
        txID: z.string().optional(),
        blockNumber: z.number().optional(),
        block_timestamp: z.number().optional(),
        ret: z.array(z.object({ contractRet: z.string().optional() }).passthrough()).optional(),
        raw_data: z.object({ contract: z.array(contractSchema) }).passthrough().optional(),
      })
      .passthrough(),
  ),
  meta,
});

export const tgTrc20PageSchema = z.object({
  success: z.boolean(),
  data: z.array(
    z
      .object({
        transaction_id: z.string(),
        block_timestamp: z.number(),
        from: z.string(),
        to: z.string(),
        type: z.string().optional(),
        value: z.string(),
        token_info: z.object({ symbol: z.string().optional(), address: z.string(), decimals: z.number().optional() }).passthrough(),
      })
      .passthrough(),
  ),
  meta,
});

function parse<T>(schema: z.ZodType<T>, data: unknown, source: string): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new UpstreamError(source, null, "réponse dans un format inattendu");
  if ((r.data as { success?: boolean }).success === false) throw new UpstreamError(source, null, "requête refusée par la source");
  return r.data;
}

const iso = (ms: number | undefined) => (ms && Number.isFinite(ms) ? new Date(ms).toISOString() : null);

function dir(from: string | null, to: string | null, address: string): Transfer["direction"] {
  if (from === address && to === address) return "self";
  return from === address ? "out" : "in";
}

/* ---------- Parseurs purs ---------- */

export interface TronAccountInfo {
  exists: boolean;
  balanceSun: string;
  usdtRaw: string;
  createdAt: string | null;
  isContract: boolean | null;
}

export function parseTgAccount(data: unknown, source: string): TronAccountInfo {
  const a = parse(tgAccountSchema, data, source).data[0];
  if (!a) return { exists: false, balanceSun: "0", usdtRaw: "0", createdAt: null, isContract: null };
  const usdt = (a.trc20 ?? []).find((t) => TRON_USDT.contract in t)?.[TRON_USDT.contract] ?? "0";
  return {
    exists: true,
    balanceSun: String(a.balance ?? 0),
    usdtRaw: /^\d+$/.test(usdt) ? usdt : "0",
    createdAt: iso(a.create_time),
    isContract: a.type ? a.type === "Contract" : false,
  };
}

/**
 * Transactions natives : virements TRX (TransferContract) et appels de contrat qui transfèrent des TRX
 * (call_value > 0). Les autres opérations (délégation de ressources, jetons TRC-10, appels sans TRX)
 * ne déplacent pas de TRX et ne sont pas listées ici ; les transferts USDT sont dans l'onglet dédié.
 */
export function parseTgTxPage(data: unknown, address: string, explorerBase: string, source: string): TransferPage {
  const p = parse(tgTxPageSchema, data, source);
  const items: Transfer[] = [];
  for (const t of p.data) {
    const c = t.raw_data?.contract[0];
    if (!c || !t.txID) continue;
    const v = c.parameter.value;
    let amount: number | undefined;
    let to: string | undefined;
    if (c.type === "TransferContract") {
      amount = v.amount;
      to = v.to_address;
    } else if (c.type === "TriggerSmartContract" && (v.call_value ?? 0) > 0) {
      amount = v.call_value;
      to = v.contract_address;
    } else continue;
    const from = v.owner_address ? tronHexToBase58(v.owner_address) : null;
    const toB58 = to ? tronHexToBase58(to) : null;
    const d = dir(from, toB58, address);
    const ret = t.ret?.[0]?.contractRet;
    items.push({
      chain: "tron",
      txid: t.txID,
      time: iso(t.block_timestamp),
      blockHeight: t.blockNumber ?? null,
      status: t.blockNumber === undefined ? "pending" : ret && ret !== "SUCCESS" ? "failed" : "confirmed",
      direction: d,
      asset: "TRX",
      contract: null,
      raw: String(amount ?? 0),
      decimals: DECIMALS.TRX,
      counterparties: [d === "out" ? toB58 : from].filter((x): x is string => !!x),
      explorerUrl: `${explorerBase}/transaction/${t.txID}`,
    });
  }
  return { items, nextCursor: p.data.length > 0 ? (p.meta?.fingerprint ?? null) : null };
}

export function parseTgTrc20Page(data: unknown, address: string, explorerBase: string, source: string): TransferPage {
  const p = parse(tgTrc20PageSchema, data, source);
  // Seuls les événements « Transfer » déplacent des jetons (les « Approval » sont ignorés).
  const items: Transfer[] = p.data.filter((t) => !t.type || t.type === "Transfer").map((t) => {
    const d = dir(t.from, t.to, address);
    return {
      chain: "tron",
      txid: t.transaction_id,
      time: iso(t.block_timestamp),
      blockHeight: null,
      status: "confirmed",
      direction: d,
      asset: t.token_info.symbol || "jeton inconnu",
      contract: t.token_info.address,
      raw: /^\d+$/.test(t.value) ? t.value : "0",
      decimals: t.token_info.decimals ?? 0,
      counterparties: [d === "out" ? t.to : t.from].filter(Boolean),
      explorerUrl: `${explorerBase}/transaction/${t.transaction_id}`,
    };
  });
  return { items, nextCursor: p.data.length > 0 ? (p.meta?.fingerprint ?? null) : null };
}

/* ---------- Fournisseur ---------- */

export class TronGridProvider implements ChainProvider {
  readonly id = "trongrid";
  readonly chain = "tron" as const;
  readonly assets: AssetOption[] = [
    { id: "native", label: "TRX", contract: null, decimals: DECIMALS.TRX },
    { id: "USDT", label: "USDT (TRC-20)", contract: TRON_USDT.contract, decimals: TRON_USDT.decimals },
    { id: "TRC20", label: "Tous les jetons TRC-20", contract: null, decimals: null },
  ];

  constructor(
    private readonly apiBase: string,
    private readonly explorerBase: string,
    readonly sourceName = "TronGrid",
  ) {}

  private url(path: string, params: Record<string, string>) {
    const u = new URL(`${this.apiBase}${path}`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    return u.toString();
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const info = parseTgAccount(await http.getJson(this.url(`/v1/accounts/${address}`, {}), { ttlSeconds: 120, address }), this.sourceName);
    let lastSeen: string | null = null;
    if (info.exists) {
      const [txs, tts] = await Promise.all([
        this.getTransfers(address, { asset: "native", cursor: null }, http),
        this.getTransfers(address, { asset: "TRC20", cursor: null }, http),
      ]);
      lastSeen = [txs.items[0]?.time, tts.items[0]?.time].filter((x): x is string => !!x).sort().at(-1) ?? null;
    }
    const balances: AssetAmount[] = [
      { asset: "TRX", contract: null, raw: info.balanceSun, decimals: DECIMALS.TRX },
      { asset: "USDT", contract: TRON_USDT.contract, raw: info.usdtRaw, decimals: TRON_USDT.decimals },
    ];
    return {
      chain: "tron",
      address,
      balances,
      txCount: null,
      tokenTransferCount: null,
      firstSeen: info.createdAt,
      lastSeen,
      firstSeenNote: info.exists
        ? "Première activité : date d'activation du compte Tron (premier TRX reçu)."
        : "Compte non activé sur Tron : aucune transaction connue.",
      isContract: info.isContract,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransfers(address: string, opts: { asset: string; cursor: string | null }, http: HttpGetter): Promise<TransferPage> {
    const asset = this.assets.find((a) => a.id === opts.asset);
    if (!asset) throw new UpstreamError(this.sourceName, null, `actif inconnu « ${opts.asset} »`);
    if (opts.cursor !== null && !/^[A-Za-z0-9]{1,1000}$/.test(opts.cursor)) {
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    }
    const q: Record<string, string> = { limit: "50", only_confirmed: "true" };
    if (opts.cursor) q.fingerprint = opts.cursor;
    const ttlSeconds = opts.cursor ? 86400 : 120;
    if (asset.id === "native") {
      const data = await http.getJson(this.url(`/v1/accounts/${address}/transactions`, q), { ttlSeconds, address });
      return parseTgTxPage(data, address, this.explorerBase, this.sourceName);
    }
    if (asset.contract) q.contract_address = asset.contract;
    const data = await http.getJson(this.url(`/v1/accounts/${address}/transactions/trc20`, q), { ttlSeconds, address });
    return parseTgTrc20Page(data, address, this.explorerBase, this.sourceName);
  }
}
