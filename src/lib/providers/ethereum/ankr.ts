import { z } from "zod";
import { type EvmChain, NATIVE_ASSET } from "@/lib/chains/types";
import { UpstreamError, ValidationError } from "@/lib/http/errors";
import { EVM_TOKENS, decodeCursor, encodeCursor } from "./blockscout";
import { decodeAbiString } from "./etherscan";
import type {
  AddressSummary,
  AssetAmount,
  AssetOption,
  ChainActivity,
  ChainProvider,
  HttpGetter,
  Movement,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/**
 * BNB Chain (BSC) : aucune source gratuite n'offre l'historique complet sans compte
 * (Etherscan le réserve à ses offres payantes, Blockscout ne couvre pas ce réseau).
 *  - Historique (transactions et transferts de jetons) : FACULTATIF, API avancée d'Ankr, offre
 *    gratuite « Freemium » (jeton ANKR_API_KEY, placé dans le chemin de l'URL et masqué au journal).
 *    Sans jeton, la fiche donne soldes, nombre de transactions envoyées et détail par txid.
 *  - Soldes, nature de l'adresse (contrat ou non) et détail d'une transaction : nœud public
 *    officiel de BNB Chain (JSON-RPC standard, sans clé).
 * Les deux reçoivent l'adresse dans le corps de la requête (POST), jamais dans l'URL.
 */

const PAGE_SIZE = 50;
export const NO_HISTORY =
  "Historique des transactions indisponible sur BNB Chain : aucune source gratuite sans compte ne le fournit. Les soldes et la recherche par identifiant de transaction (txid) restent disponibles ; pour l'historique, consultez bscscan.com (lien « Explorateur » de la fiche).";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

/* ---------- Schémas ---------- */

const rpcEnvelope = z
  .object({
    result: z.unknown().optional(),
    error: z
      .object({ code: z.number().optional(), message: z.string().optional() })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

const ankrTx = z
  .object({
    blockNumber: z.string().nullable().optional(),
    from: z.string(),
    to: z.string().nullable().optional(),
    contractAddress: z.string().nullable().optional(),
    hash: z.string(),
    status: z.string().nullable().optional(),
    timestamp: z.string().nullable().optional(),
    value: z.string().nullable().optional(),
  })
  .passthrough();

const ankrTxPage = z
  .object({ transactions: z.array(z.unknown()).nullable().optional(), nextPageToken: z.string().nullable().optional() })
  .passthrough();

const ankrTransfer = z
  .object({
    blockHeight: z.union([z.number(), z.string()]).nullable().optional(),
    contractAddress: z.string(),
    fromAddress: z.string().nullable().optional(),
    toAddress: z.string().nullable().optional(),
    timestamp: z.union([z.number(), z.string()]).nullable().optional(),
    tokenDecimals: z.union([z.number(), z.string()]).nullable().optional(),
    tokenSymbol: z.string().nullable().optional(),
    transactionHash: z.string(),
    value: z.string().nullable().optional(),
    valueRawInteger: z.string().nullable().optional(),
  })
  .passthrough();

const ankrTransferPage = z
  .object({ transfers: z.array(z.unknown()).nullable().optional(), nextPageToken: z.string().nullable().optional() })
  .passthrough();

const rpcTx = z
  .object({
    hash: z.string(),
    from: z.string(),
    to: z.string().nullable(),
    value: z.string(),
    blockNumber: z.string().nullable(),
  })
  .passthrough();

const rpcReceipt = z
  .object({
    status: z.string().nullable().optional(),
    gasUsed: z.string(),
    effectiveGasPrice: z.string().nullable().optional(),
    contractAddress: z.string().nullable().optional(),
    logs: z.array(z.object({ address: z.string(), topics: z.array(z.string()), data: z.string() }).passthrough()),
  })
  .passthrough();

const rpcBlock = z.object({ timestamp: z.string() }).passthrough();

/* ---------- Outils purs ---------- */

function fail(source: string, detail: string): never {
  throw new UpstreamError(source, null, detail);
}

/** Résultat d'une réponse JSON-RPC 2.0 ; une erreur de la source devient une UpstreamError lisible. */
export function unwrapJsonRpc(data: unknown, source: string): unknown {
  const r = rpcEnvelope.safeParse(data);
  if (!r.success) fail(source, "réponse dans un format inattendu");
  if (r.data.error) fail(source, (r.data.error.message ?? "erreur").slice(0, 160));
  return r.data.result ?? null;
}

const same = (a: string | null | undefined, b: string) => !!a && a.toLowerCase() === b.toLowerCase();

function direction(
  from: string | null | undefined,
  to: string | null | undefined,
  address: string,
): Transfer["direction"] {
  const isFrom = same(from, address);
  const isTo = same(to, address);
  if (isFrom && isTo) return "self";
  return isFrom ? "out" : "in";
}

export const hexToDec = (h: string | null | undefined) =>
  h && /^0x[0-9a-f]*$/i.test(h) ? BigInt(h === "0x" ? "0x0" : h).toString() : "0";

/** Horodatage en secondes (nombre, chaîne décimale ou hexadécimale) → ISO 8601 UTC. */
export function secondsToIso(v: number | string | null | undefined): string | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : /^0x/i.test(v) ? Number(hexToDec(v)) : Number(v);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}

const toInt = (v: number | string | null | undefined): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : /^0x/i.test(v) ? Number(hexToDec(v)) : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Montant décimal lisible (« 12.5 ») → entier brut en chaîne, selon les décimales du jeton. */
export function decimalToRaw(value: string, decimals: number): string {
  const m = /^(\d*)(?:\.(\d*))?$/.exec(value.trim());
  if (!m) return "0";
  const frac = (m[2] ?? "").slice(0, decimals).padEnd(decimals, "0");
  const raw = `${m[1] || "0"}${frac}`.replace(/^0+(?=\d)/, "");
  return raw || "0";
}

const topicToAddress = (t: string) => `0x${t.slice(-40)}`;

function cursorFrom(token: string | null | undefined, count: number): string | null {
  return token && count > 0 ? encodeCursor({ token }) : null;
}

export function parseAnkrTxPage(
  data: unknown,
  address: string,
  explorerBase: string,
  source: string,
  chain: EvmChain,
): TransferPage {
  const r = ankrTxPage.safeParse(unwrapJsonRpc(data, source));
  if (!r.success) fail(source, "liste de transactions dans un format inattendu");
  const list = r.data.transactions ?? [];
  const items: Transfer[] = list.map((x) => {
    const t = ankrTx.safeParse(x);
    if (!t.success) fail(source, "transaction dans un format inattendu");
    const to = t.data.to || t.data.contractAddress || null;
    const dir = direction(t.data.from, to, address);
    return {
      chain,
      txid: t.data.hash,
      time: secondsToIso(t.data.timestamp),
      blockHeight: toInt(t.data.blockNumber),
      status: t.data.status === "0x0" ? "failed" : "confirmed",
      direction: dir,
      asset: NATIVE_ASSET[chain].symbol,
      contract: null,
      raw: hexToDec(t.data.value),
      decimals: 18,
      counterparties: [dir === "out" ? to : t.data.from].filter((v): v is string => !!v),
      explorerUrl: `${explorerBase}/tx/${t.data.hash}`,
    };
  });
  return { items, nextCursor: cursorFrom(r.data.nextPageToken, list.length) };
}

/**
 * Transferts de jetons. Ankr ne filtre pas par contrat : le filtre (USDT, USDC) s'applique ici,
 * page par page ; le curseur suit la page brute pour ne rien sauter.
 */
export function parseAnkrTransferPage(
  data: unknown,
  address: string,
  explorerBase: string,
  source: string,
  chain: EvmChain,
  contract: string | null,
): TransferPage {
  const r = ankrTransferPage.safeParse(unwrapJsonRpc(data, source));
  if (!r.success) fail(source, "liste de transferts dans un format inattendu");
  const list = r.data.transfers ?? [];
  const items: Transfer[] = [];
  for (const x of list) {
    const t = ankrTransfer.safeParse(x);
    if (!t.success) fail(source, "transfert de jeton dans un format inattendu");
    if (contract && !same(t.data.contractAddress, contract)) continue;
    const d = toInt(t.data.tokenDecimals ?? null);
    const decimals = d !== null && Number.isInteger(d) && d >= 0 && d <= 36 ? d : 0;
    const raw =
      t.data.valueRawInteger && /^\d+$/.test(t.data.valueRawInteger)
        ? t.data.valueRawInteger
        : decimalToRaw(t.data.value ?? "0", decimals);
    const dir = direction(t.data.fromAddress, t.data.toAddress, address);
    items.push({
      chain,
      txid: t.data.transactionHash,
      time: secondsToIso(t.data.timestamp),
      blockHeight: toInt(t.data.blockHeight),
      status: "confirmed",
      direction: dir,
      asset: t.data.tokenSymbol || "jeton inconnu",
      contract: t.data.contractAddress,
      raw,
      decimals,
      counterparties: [dir === "out" ? t.data.toAddress : t.data.fromAddress].filter((v): v is string => !!v),
      explorerUrl: `${explorerBase}/tx/${t.data.transactionHash}`,
    });
  }
  return { items, nextCursor: cursorFrom(r.data.nextPageToken, list.length) };
}

/* ---------- Fournisseur ---------- */

export class AnkrProvider implements ChainProvider {
  readonly id = "ankr";
  readonly assets: AssetOption[];
  private readonly tokens: (typeof EVM_TOKENS)[EvmChain];

  constructor(
    private readonly ankrBase: string,
    private readonly ankrKey: string | null,
    /** Nom du réseau chez Ankr (« bsc »). */
    private readonly ankrChain: string,
    private readonly rpcBase: string,
    private readonly explorerBase: string,
    readonly sourceName: string,
    readonly chain: EvmChain,
  ) {
    this.tokens = EVM_TOKENS[chain];
    this.assets = [
      { id: "native", label: NATIVE_ASSET[chain].symbol, contract: null, decimals: 18 },
      { id: "USDT", label: "USDT (BEP-20)", contract: this.tokens.USDT.contract, decimals: this.tokens.USDT.decimals },
      { id: "USDC", label: "USDC (BEP-20)", contract: this.tokens.USDC.contract, decimals: this.tokens.USDC.decimals },
      { id: "ERC20", label: "Tous les jetons BEP-20", contract: null, decimals: null },
    ];
  }

  private body(method: string, params: unknown) {
    // Identifiant fixe : la clé de cache dépend du corps, il ne doit pas varier d'un appel à l'autre.
    return { jsonrpc: "2.0", id: 1, method, params };
  }

  private async ankr(
    http: HttpGetter,
    address: string,
    ttlSeconds: number,
    method: string,
    params: Record<string, unknown>,
  ) {
    if (!this.ankrKey) throw new ValidationError(NO_HISTORY);
    return http.getJson(`${this.ankrBase}/${this.ankrKey}`, {
      ttlSeconds,
      address,
      body: this.body(method, { blockchain: this.ankrChain, ...params }),
    });
  }

  private async rpc(
    http: HttpGetter,
    address: string,
    ttlSeconds: number,
    method: string,
    params: unknown[],
  ): Promise<unknown> {
    return unwrapJsonRpc(
      await http.getJson(this.rpcBase, { ttlSeconds, address, body: this.body(method, params) }),
      this.sourceName,
    );
  }

  private async ethCall(http: HttpGetter, address: string, to: string, data: string): Promise<string | null> {
    try {
      const r = await this.rpc(http, address, 300, "eth_call", [{ to, data }, "latest"]);
      return typeof r === "string" ? r : null;
    } catch {
      return null;
    }
  }

  private async balances(address: string, http: HttpGetter): Promise<AssetAmount[]> {
    const native = await this.rpc(http, address, 120, "eth_getBalance", [address, "latest"]);
    const balances: AssetAmount[] = [
      {
        asset: NATIVE_ASSET[this.chain].symbol,
        contract: null,
        raw: hexToDec(typeof native === "string" ? native : null),
        decimals: 18,
      },
    ];
    const arg = address.toLowerCase().replace(/^0x/, "").padStart(64, "0");
    for (const [symbol, t] of Object.entries(this.tokens)) {
      const r = await this.rpc(http, address, 120, "eth_call", [
        { to: t.contract, data: `0x70a08231${arg}` },
        "latest",
      ]);
      balances.push({
        asset: symbol,
        contract: t.contract,
        raw: hexToDec(typeof r === "string" ? r.slice(0, 66) : null),
        decimals: t.decimals,
      });
    }
    return balances;
  }

  /** Première (ordre croissant) ou dernière (décroissant) date d'activité, transactions et jetons confondus. */
  private async edge(address: string, http: HttpGetter, desc: boolean): Promise<string | null> {
    const ttl = desc ? 120 : 86400;
    const [txs, tts] = await Promise.all([
      this.ankr(http, address, ttl, "ankr_getTransactionsByAddress", { address, descOrder: desc, pageSize: 1 }),
      this.ankr(http, address, ttl, "ankr_getTokenTransfers", { address, descOrder: desc, pageSize: 1 }),
    ]);
    const dates = [
      parseAnkrTxPage(txs, address, this.explorerBase, this.sourceName, this.chain).items[0]?.time,
      parseAnkrTransferPage(tts, address, this.explorerBase, this.sourceName, this.chain, null).items[0]?.time,
    ]
      .filter((x): x is string => !!x)
      .sort();
    return (desc ? dates.at(-1) : dates[0]) ?? null;
  }

  /** Nombre de transactions envoyées par l'adresse (« nonce »), lu sur le nœud public. */
  private async sentCount(address: string, http: HttpGetter): Promise<number | null> {
    try {
      const n = await this.rpc(http, address, 120, "eth_getTransactionCount", [address, "latest"]);
      return typeof n === "string" ? Number(hexToDec(n)) : null;
    } catch {
      return null;
    }
  }

  async getActivity(address: string, http: HttpGetter): Promise<ChainActivity> {
    const balances = await this.balances(address, http);
    const sent = await this.sentCount(address, http);
    const last = this.ankrKey ? await this.edge(address, http, true) : null;
    return { active: !!last || (sent ?? 0) > 0 || balances.some((b) => b.raw !== "0"), balances, txCount: null };
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const balances = await this.balances(address, http);
    let isContract: boolean | null = null;
    try {
      const code = await this.rpc(http, address, 86400, "eth_getCode", [address, "latest"]);
      if (typeof code === "string") isContract = code !== "0x" && code !== "0x0";
    } catch {
      isContract = null;
    }
    const firstSeen = this.ankrKey ? await this.edge(address, http, false) : null;
    const lastSeen = firstSeen ? await this.edge(address, http, true) : null;
    let firstSeenNote: string | null = null;
    if (!this.ankrKey) {
      const sent = await this.sentCount(address, http);
      firstSeenNote = `Dates non disponibles sans historique${sent === null ? "" : ` · ${sent} transaction${sent > 1 ? "s" : ""} envoyée${sent > 1 ? "s" : ""}`}`;
    }
    return {
      chain: this.chain,
      address,
      balances,
      txCount: null,
      tokenTransferCount: null,
      firstSeen,
      lastSeen,
      firstSeenNote,
      isContract,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const key = `tx:${txid}`;
    const txRaw = await this.rpc(http, key, 300, "eth_getTransactionByHash", [txid]);
    if (txRaw === null || txRaw === undefined) return null;
    const tx = rpcTx.safeParse(txRaw);
    if (!tx.success) fail(this.sourceName, "transaction dans un format inattendu");
    const native = NATIVE_ASSET[this.chain];
    const pending = !tx.data.blockNumber;

    let time: string | null = null;
    let status: TxDetail["status"] = pending ? "pending" : "confirmed";
    let fee: AssetAmount | null = null;
    const movements: Movement[] = [];
    let createdContract: string | null = null;
    if (!pending) {
      const rc = rpcReceipt.safeParse(await this.rpc(http, key, 300, "eth_getTransactionReceipt", [txid]));
      const blk = rpcBlock.safeParse(
        await this.rpc(http, key, 86400, "eth_getBlockByNumber", [tx.data.blockNumber, false]),
      );
      if (blk.success) time = secondsToIso(blk.data.timestamp);
      if (rc.success) {
        if (rc.data.status === "0x0") status = "failed";
        createdContract = rc.data.contractAddress ?? null;
        if (rc.data.effectiveGasPrice) {
          fee = {
            asset: native.symbol,
            contract: null,
            raw: (BigInt(rc.data.gasUsed) * BigInt(rc.data.effectiveGasPrice)).toString(),
            decimals: 18,
          };
        }
        const meta = new Map<string, { symbol: string; decimals: number }>();
        for (const [symbol, t] of Object.entries(this.tokens))
          meta.set(t.contract.toLowerCase(), { symbol, decimals: t.decimals });
        // Transferts de jetons : événement Transfer à 3 sujets (les NFT en ont 4).
        const logs = rc.data.logs
          .filter((l) => l.topics[0]?.toLowerCase() === TRANSFER_TOPIC && l.topics.length === 3)
          .slice(0, 50);
        for (const l of logs) {
          const c = l.address.toLowerCase();
          if (!meta.has(c) && meta.size < 12) {
            const [sym, dec] = await Promise.all([
              this.ethCall(http, key, c, "0x95d89b41"),
              this.ethCall(http, key, c, "0x313ce567"),
            ]);
            const d = Number(hexToDec(dec));
            meta.set(c, {
              symbol: (sym && decodeAbiString(sym)) || "jeton inconnu",
              decimals: Number.isInteger(d) && d <= 36 ? d : 0,
            });
          }
          const m = meta.get(c) ?? { symbol: "jeton inconnu", decimals: 0 };
          movements.push({
            from: topicToAddress(l.topics[1]),
            to: topicToAddress(l.topics[2]),
            asset: m.symbol,
            contract: l.address,
            raw: hexToDec(l.data.slice(0, 66)),
            decimals: m.decimals,
          });
        }
      }
    }
    const value = hexToDec(tx.data.value);
    if (value !== "0")
      movements.unshift({
        from: tx.data.from,
        to: tx.data.to ?? createdContract,
        asset: native.symbol,
        contract: null,
        raw: value,
        decimals: 18,
      });
    return {
      chain: this.chain,
      txid: tx.data.hash,
      time,
      blockHeight: tx.data.blockNumber ? Number(hexToDec(tx.data.blockNumber)) : null,
      status,
      fee,
      explorerUrl: `${this.explorerBase}/tx/${tx.data.hash}`,
      movements,
      truncated: false,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null },
    http: HttpGetter,
  ): Promise<TransferPage> {
    const asset = this.assets.find((a) => a.id === opts.asset);
    if (!asset) throw new UpstreamError(this.sourceName, null, `actif inconnu « ${opts.asset} »`);
    const pageToken = opts.cursor ? decodeCursor(opts.cursor).token : undefined;
    if (opts.cursor && (typeof pageToken !== "string" || !pageToken))
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    const ttl = pageToken ? 3600 : 120;
    const params = { address, descOrder: true, pageSize: PAGE_SIZE, ...(pageToken ? { pageToken } : {}) };
    if (asset.id === "native") {
      return parseAnkrTxPage(
        await this.ankr(http, address, ttl, "ankr_getTransactionsByAddress", params),
        address,
        this.explorerBase,
        this.sourceName,
        this.chain,
      );
    }
    return parseAnkrTransferPage(
      await this.ankr(http, address, ttl, "ankr_getTokenTransfers", params),
      address,
      this.explorerBase,
      this.sourceName,
      this.chain,
      asset.contract,
    );
  }
}
