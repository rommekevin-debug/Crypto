import { z } from "zod";
import { type EvmChain, NATIVE_ASSET } from "@/lib/chains/types";
import { UpstreamError } from "@/lib/http/errors";
import { EVM_TOKENS, decodeCursor, encodeCursor } from "./blockscout";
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
 * Source « API V2 d'Etherscan » (un seul point d'accès, réseau choisi par chainid).
 * Utilisée pour les réseaux que Blockscout réserve à ses offres payantes mais qu'Etherscan laisse
 * dans son offre gratuite (Polygon). Clé gratuite obligatoire : ETHERSCAN_API_KEY.
 */

const PAGE_SIZE = 50;
/** Etherscan refuse page × offset > 10 000. */
const MAX_PAGE = Math.floor(10000 / PAGE_SIZE);
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

/* ---------- Schémas ---------- */

const envelope = z.object({ status: z.string(), message: z.string(), result: z.unknown() }).passthrough();

const txItem = z
  .object({
    blockNumber: z.string(),
    timeStamp: z.string(),
    hash: z.string(),
    from: z.string(),
    to: z.string().nullable(),
    value: z.string(),
    isError: z.string().optional(),
    txreceipt_status: z.string().optional(),
    contractAddress: z.string().optional(),
  })
  .passthrough();

const tokenItem = z
  .object({
    blockNumber: z.string(),
    timeStamp: z.string(),
    hash: z.string(),
    from: z.string(),
    to: z.string().nullable(),
    value: z.string(),
    contractAddress: z.string(),
    tokenSymbol: z.string().nullable().optional(),
    tokenDecimal: z.string().nullable().optional(),
  })
  .passthrough();

const rpc = z.object({ result: z.unknown() }).passthrough();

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

/* ---------- Parseurs purs ---------- */

function fail(source: string, detail: string): never {
  throw new UpstreamError(source, null, detail);
}

/**
 * Lit l'enveloppe Etherscan. « No transactions found » / « No records found » : liste vide, pas une erreur.
 * Toute autre réponse status = 0 est une erreur de la source (clé invalide, réseau non couvert…).
 */
export function unwrapList(data: unknown, source: string): unknown[] {
  const r = envelope.safeParse(data);
  if (!r.success) fail(source, "réponse dans un format inattendu");
  if (Array.isArray(r.data.result)) return r.data.result;
  if (
    r.data.status === "0" &&
    /no (transactions|records|token transfers)/i.test(r.data.message + String(r.data.result ?? ""))
  )
    return [];
  fail(source, typeof r.data.result === "string" ? r.data.result.slice(0, 160) : r.data.message.slice(0, 160));
}

export function unwrapString(data: unknown, source: string): string {
  const r = envelope.safeParse(data);
  if (!r.success) fail(source, "réponse dans un format inattendu");
  if (r.data.status !== "1" || typeof r.data.result !== "string") {
    fail(source, typeof r.data.result === "string" ? r.data.result.slice(0, 160) : r.data.message.slice(0, 160));
  }
  return r.data.result;
}

/** Résultat d'un appel « proxy » (JSON-RPC relayé par Etherscan). */
export function unwrapRpc(data: unknown, source: string): unknown {
  const r = rpc.safeParse(data);
  if (!r.success) fail(source, "réponse dans un format inattendu");
  // Erreur Etherscan sous forme d'enveloppe { status: "0", message: "NOTOK", result: "..." }.
  if ((r.data as { status?: unknown }).status === "0") fail(source, String(r.data.result ?? "erreur").slice(0, 160));
  return r.data.result;
}

const same = (a: string | null | undefined, b: string) => !!a && a.toLowerCase() === b.toLowerCase();

function direction(from: string | null, to: string | null, address: string): Transfer["direction"] {
  const isFrom = same(from, address);
  const isTo = same(to, address);
  if (isFrom && isTo) return "self";
  return isFrom ? "out" : "in";
}

function secondsToIso(s: string): string | null {
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}

const hexToDec = (h: string | null | undefined) =>
  h && /^0x[0-9a-f]*$/i.test(h) ? BigInt(h === "0x" ? "0x0" : h).toString() : "0";
const topicToAddress = (t: string) => `0x${t.slice(-40)}`;

function nextCursor(page: number, count: number): string | null {
  return count < PAGE_SIZE || page >= MAX_PAGE ? null : encodeCursor({ page: String(page + 1) });
}

export function parseEsTxList(
  data: unknown,
  address: string,
  page: number,
  explorerBase: string,
  source: string,
  chain: EvmChain,
): TransferPage {
  const items: Transfer[] = unwrapList(data, source).map((x) => {
    const t = txItem.safeParse(x);
    if (!t.success) fail(source, "transaction dans un format inattendu");
    const to = t.data.to || t.data.contractAddress || null;
    const dir = direction(t.data.from, to, address);
    return {
      chain,
      txid: t.data.hash,
      time: secondsToIso(t.data.timeStamp),
      blockHeight: Number(t.data.blockNumber) || null,
      status: t.data.isError === "1" || t.data.txreceipt_status === "0" ? "failed" : "confirmed",
      direction: dir,
      asset: NATIVE_ASSET[chain].symbol,
      contract: null,
      raw: /^\d+$/.test(t.data.value) ? t.data.value : "0",
      decimals: 18,
      counterparties: [dir === "out" ? to : t.data.from].filter((v): v is string => !!v),
      explorerUrl: `${explorerBase}/tx/${t.data.hash}`,
    };
  });
  return { items, nextCursor: nextCursor(page, items.length) };
}

export function parseEsTokenTx(
  data: unknown,
  address: string,
  page: number,
  explorerBase: string,
  source: string,
  chain: EvmChain,
): TransferPage {
  const items: Transfer[] = unwrapList(data, source).map((x) => {
    const t = tokenItem.safeParse(x);
    if (!t.success) fail(source, "transfert de jeton dans un format inattendu");
    const dir = direction(t.data.from, t.data.to, address);
    const decimals = Number(t.data.tokenDecimal ?? "0");
    return {
      chain,
      txid: t.data.hash,
      time: secondsToIso(t.data.timeStamp),
      blockHeight: Number(t.data.blockNumber) || null,
      status: "confirmed",
      direction: dir,
      asset: t.data.tokenSymbol || "jeton inconnu",
      contract: t.data.contractAddress,
      raw: /^\d+$/.test(t.data.value) ? t.data.value : "0",
      decimals: Number.isInteger(decimals) && decimals >= 0 && decimals <= 36 ? decimals : 0,
      counterparties: [dir === "out" ? t.data.to : t.data.from].filter((v): v is string => !!v),
      explorerUrl: `${explorerBase}/tx/${t.data.hash}`,
    };
  });
  return { items, nextCursor: nextCursor(page, items.length) };
}

/** Décode une chaîne ABI (retour de symbol()) ; tolère les jetons anciens qui renvoient un bytes32. */
export function decodeAbiString(hex: string): string | null {
  const h = hex.replace(/^0x/, "");
  if (!h || !/^[0-9a-f]*$/i.test(h)) return null;
  let bytes: Buffer;
  if (h.length >= 128) {
    const len = Number.parseInt(h.slice(64, 128), 16);
    if (!Number.isFinite(len) || len > 64) return null;
    bytes = Buffer.from(h.slice(128, 128 + len * 2), "hex");
  } else {
    bytes = Buffer.from(h.slice(0, 64), "hex");
  }
  const s = bytes.toString("utf8").replace(/\0+$/, "").trim();
  return s && s.length <= 20 && /^[\x20-\x7e]+$/.test(s) ? s : null;
}

/* ---------- Fournisseur ---------- */

export class EtherscanProvider implements ChainProvider {
  readonly id = "etherscan";
  readonly assets: AssetOption[];
  private readonly tokens: (typeof EVM_TOKENS)[EvmChain];

  constructor(
    private readonly apiBase: string,
    private readonly chainId: number,
    private readonly explorerBase: string,
    private readonly apiKey: string | null,
    readonly sourceName: string,
    readonly chain: EvmChain,
  ) {
    this.tokens = EVM_TOKENS[chain];
    this.assets = [
      { id: "native", label: NATIVE_ASSET[chain].symbol, contract: null, decimals: 18 },
      { id: "USDT", label: "USDT (ERC-20)", contract: this.tokens.USDT.contract, decimals: 6 },
      { id: "USDC", label: "USDC (ERC-20)", contract: this.tokens.USDC.contract, decimals: 6 },
      { id: "ERC20", label: "Tous les jetons ERC-20", contract: null, decimals: null },
    ];
  }

  private url(params: Record<string, string>) {
    // Etherscan : « …/v2/api?chainid= » ; une source compatible (Routescan) donne directement son point d'accès « …/api ».
    const u = new URL(/\/api$/.test(this.apiBase) ? this.apiBase : `${this.apiBase}/v2/api`);
    u.searchParams.set("chainid", String(this.chainId));
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (this.apiKey) u.searchParams.set("apikey", this.apiKey);
    return u.toString();
  }

  private async call(http: HttpGetter, address: string, ttlSeconds: number, params: Record<string, string>) {
    return http.getJson(this.url(params), { ttlSeconds, address });
  }

  private async ethCall(http: HttpGetter, address: string, to: string, data: string): Promise<string | null> {
    try {
      const r = unwrapRpc(
        await this.call(http, address, 300, { module: "proxy", action: "eth_call", to, data, tag: "latest" }),
        this.sourceName,
      );
      return typeof r === "string" ? r : null;
    } catch {
      return null;
    }
  }

  private async balances(address: string, http: HttpGetter): Promise<AssetAmount[]> {
    const native = unwrapString(
      await this.call(http, address, 120, { module: "account", action: "balance", address, tag: "latest" }),
      this.sourceName,
    );
    const balances: AssetAmount[] = [
      {
        asset: NATIVE_ASSET[this.chain].symbol,
        contract: null,
        raw: /^\d+$/.test(native) ? native : "0",
        decimals: 18,
      },
    ];
    for (const [symbol, t] of Object.entries(this.tokens)) {
      const raw = unwrapString(
        await this.call(http, address, 120, {
          module: "account",
          action: "tokenbalance",
          contractaddress: t.contract,
          address,
          tag: "latest",
        }),
        this.sourceName,
      );
      balances.push({ asset: symbol, contract: t.contract, raw: /^\d+$/.test(raw) ? raw : "0", decimals: t.decimals });
    }
    return balances;
  }

  private async firstSeen(address: string, http: HttpGetter): Promise<string | null> {
    const first = async (action: string) => {
      const items = unwrapList(
        await this.call(http, address, 86400, {
          module: "account",
          action,
          address,
          sort: "asc",
          page: "1",
          offset: "1",
        }),
        this.sourceName,
      );
      const t = z.object({ timeStamp: z.string() }).passthrough().safeParse(items[0]);
      return t.success ? secondsToIso(t.data.timeStamp) : null;
    };
    return (await Promise.all([first("txlist"), first("tokentx")])).filter((x): x is string => !!x).sort()[0] ?? null;
  }

  async getActivity(address: string, http: HttpGetter): Promise<ChainActivity> {
    const balances = await this.balances(address, http);
    const seen = await this.firstSeen(address, http);
    return { active: !!seen || balances.some((b) => b.raw !== "0"), balances, txCount: null };
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const balances = await this.balances(address, http);

    let isContract: boolean | null = null;
    try {
      const code = unwrapRpc(
        await this.call(http, address, 86400, { module: "proxy", action: "eth_getCode", address, tag: "latest" }),
        this.sourceName,
      );
      if (typeof code === "string") isContract = code !== "0x" && code !== "0x0";
    } catch {
      isContract = null;
    }

    const firstSeen = await this.firstSeen(address, http);
    let lastSeen: string | null = null;
    if (firstSeen) {
      const [txs, tts] = await Promise.all([
        this.getTransfers(address, { asset: "native", cursor: null }, http),
        this.getTransfers(address, { asset: "ERC20", cursor: null }, http),
      ]);
      lastSeen =
        [txs.items[0]?.time, tts.items[0]?.time]
          .filter((x): x is string => !!x)
          .sort()
          .at(-1) ?? null;
    }

    return {
      chain: this.chain,
      address,
      balances,
      // L'offre gratuite d'Etherscan ne donne pas de compteur de transactions.
      txCount: null,
      tokenTransferCount: null,
      firstSeen,
      lastSeen,
      firstSeenNote: null,
      isContract,
      providerTags: [],
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const key = `tx:${txid}`;
    const txRaw = unwrapRpc(
      await this.call(http, key, 300, { module: "proxy", action: "eth_getTransactionByHash", txhash: txid }),
      this.sourceName,
    );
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
      const rc = rpcReceipt.safeParse(
        unwrapRpc(
          await this.call(http, key, 300, { module: "proxy", action: "eth_getTransactionReceipt", txhash: txid }),
          this.sourceName,
        ),
      );
      const blk = rpcBlock.safeParse(
        unwrapRpc(
          await this.call(http, key, 86400, {
            module: "proxy",
            action: "eth_getBlockByNumber",
            tag: tx.data.blockNumber!,
            boolean: "false",
          }),
          this.sourceName,
        ),
      );
      if (blk.success) time = secondsToIso(hexToDec(blk.data.timestamp));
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
        // Transferts ERC-20 : événement Transfer à 3 sujets (les NFT ERC-721 en ont 4).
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
    const page = opts.cursor ? Number(decodeCursor(opts.cursor).page) : 1;
    if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE)
      throw new UpstreamError(this.sourceName, null, "curseur de pagination invalide");
    const ttl = page > 1 ? 3600 : 120;
    const base = {
      module: "account",
      address,
      page: String(page),
      offset: String(PAGE_SIZE),
      sort: "desc",
      startblock: "0",
      endblock: "99999999999",
    };
    if (asset.id === "native") {
      return parseEsTxList(
        await this.call(http, address, ttl, { ...base, action: "txlist" }),
        address,
        page,
        this.explorerBase,
        this.sourceName,
        this.chain,
      );
    }
    const q: Record<string, string> = { ...base, action: "tokentx" };
    if (asset.contract) q.contractaddress = asset.contract;
    return parseEsTokenTx(
      await this.call(http, address, ttl, q),
      address,
      page,
      this.explorerBase,
      this.sourceName,
      this.chain,
    );
  }
}
