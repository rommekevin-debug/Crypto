import { z } from "zod";
import { NATIVE_ASSET } from "@/lib/chains/types";
import { UpstreamError } from "@/lib/http/errors";
import { decodeCursor, encodeCursor } from "../ethereum/blockscout";
import type {
  AddressSummary,
  AssetAmount,
  AssetOption,
  ChainProvider,
  HttpGetter,
  Movement,
  ProgressFn,
  Transfer,
  TransferPage,
  TxDetail,
} from "../types";

/**
 * Solana : nœud public officiel (JSON-RPC, sans clé ni compte).
 * L'adresse va dans le corps de la requête (POST), jamais dans l'URL.
 *
 * Particularité : les jetons (USDT, USDC…) ne sont pas détenus par le portefeuille lui-même mais
 * par des « comptes de jetons » qui lui appartiennent. Un jeton reçu touche le compte de jetons,
 * pas forcément le portefeuille : l'historique d'un jeton se lit donc sur ces comptes.
 */

export const SOL_TOKENS = {
  USDT: { mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals: 6 },
  USDC: { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 },
} as const;

const KNOWN_MINTS: Record<string, string> = {
  [SOL_TOKENS.USDT.mint]: "USDT",
  [SOL_TOKENS.USDC.mint]: "USDC",
  So11111111111111111111111111111111111111112: "wSOL",
};

const TOKEN_PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];

/** Signatures lues par source et par page, et transactions détaillées au plus par page. */
const SIG_LIMIT = 15;
const MAX_TX_PER_PAGE = 20;
/** Comptes de jetons examinés au plus pour « tous les jetons ». */
const MAX_TOKEN_ACCOUNTS = 5;
const SOURCE_KEYS = ["sa", "sb", "sc", "sd", "se", "sf"];

export function mintLabel(mint: string): string {
  return KNOWN_MINTS[mint] ?? `jeton ${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

/* ---------- Schémas ---------- */

const envelope = z
  .object({
    result: z.unknown().optional(),
    error: z
      .object({ code: z.number().optional(), message: z.string().optional() })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

const sigInfo = z
  .object({
    signature: z.string(),
    slot: z.number(),
    blockTime: z.number().nullable().optional(),
    err: z.unknown().optional(),
  })
  .passthrough();

const uiAmount = z.object({ amount: z.string(), decimals: z.number() }).passthrough();
const tokenBalance = z
  .object({
    accountIndex: z.number(),
    mint: z.string(),
    owner: z.string().nullable().optional(),
    uiTokenAmount: uiAmount,
  })
  .passthrough();

const accountKey = z.union([
  z.string(),
  z.object({ pubkey: z.string(), signer: z.boolean().optional() }).passthrough(),
]);

const instruction = z
  .object({
    program: z.string().optional(),
    parsed: z
      .union([
        z.object({ type: z.string().optional(), info: z.record(z.string(), z.unknown()).optional() }).passthrough(),
        z.string(),
      ])
      .optional(),
  })
  .passthrough();

export const solTxSchema = z
  .object({
    slot: z.number(),
    blockTime: z.number().nullable().optional(),
    meta: z
      .object({
        err: z.unknown().optional(),
        fee: z.number(),
        preBalances: z.array(z.number()),
        postBalances: z.array(z.number()),
        preTokenBalances: z.array(tokenBalance).nullable().optional(),
        postTokenBalances: z.array(tokenBalance).nullable().optional(),
        innerInstructions: z
          .array(z.object({ instructions: z.array(instruction) }).passthrough())
          .nullable()
          .optional(),
      })
      .passthrough()
      .nullable(),
    transaction: z.object({
      signatures: z.array(z.string()),
      message: z.object({ accountKeys: z.array(accountKey), instructions: z.array(instruction) }).passthrough(),
    }),
  })
  .passthrough();
export type SolTx = z.infer<typeof solTxSchema>;

const tokenAccount = z
  .object({
    pubkey: z.string(),
    account: z
      .object({
        data: z
          .object({
            parsed: z
              .object({
                info: z
                  .object({ mint: z.string(), owner: z.string(), state: z.string().optional(), tokenAmount: uiAmount })
                  .passthrough(),
              })
              .passthrough(),
          })
          .passthrough(),
      })
      .passthrough(),
  })
  .passthrough();

/* ---------- Outils purs ---------- */

function fail(source: string, detail: string): never {
  throw new UpstreamError(source, null, detail);
}

export function unwrapRpc(data: unknown, source: string): unknown {
  const r = envelope.safeParse(data);
  if (!r.success) fail(source, "réponse dans un format inattendu");
  if (r.data.error) fail(source, (r.data.error.message ?? "erreur").slice(0, 160));
  return r.data.result ?? null;
}

const iso = (s: number | null | undefined) => (s && s > 0 ? new Date(s * 1000).toISOString() : null);
const keyOf = (k: z.infer<typeof accountKey>) => (typeof k === "string" ? k : k.pubkey);

/** Variation des soldes d'une transaction : SOL par compte, jetons par (propriétaire, mint). */
export function balanceChanges(tx: SolTx) {
  const keys = tx.transaction.message.accountKeys.map(keyOf);
  const meta = tx.meta;
  const sol = new Map<string, bigint>();
  const tokens = new Map<string, { owner: string; mint: string; decimals: number; delta: bigint }>();
  if (!meta) return { keys, sol, tokens };
  keys.forEach((k, i) => {
    let d = BigInt(meta.postBalances[i] ?? 0) - BigInt(meta.preBalances[i] ?? 0);
    // Le payeur (premier compte) règle les frais : ils ne sont pas un transfert.
    if (i === 0) d += BigInt(meta.fee);
    if (d !== BigInt(0)) sol.set(k, (sol.get(k) ?? BigInt(0)) + d);
  });
  const add = (b: z.infer<typeof tokenBalance>, sign: 1 | -1) => {
    const owner = b.owner ?? keys[b.accountIndex] ?? "?";
    const id = `${owner}|${b.mint}`;
    const cur = tokens.get(id) ?? { owner, mint: b.mint, decimals: b.uiTokenAmount.decimals, delta: BigInt(0) };
    cur.delta += BigInt(sign) * BigInt(b.uiTokenAmount.amount);
    tokens.set(id, cur);
  };
  for (const b of meta.preTokenBalances ?? []) add(b, -1);
  for (const b of meta.postTokenBalances ?? []) add(b, 1);
  return { keys, sol, tokens };
}

const abs = (v: bigint) => (v < BigInt(0) ? -v : v);

/** Les contreparties : comptes dont le solde a bougé en sens inverse, les plus gros d'abord (3 au plus). */
function opposite(entries: [string, bigint][], self: string, delta: bigint): string[] {
  return entries
    .filter(([k, d]) => k !== self && (delta > BigInt(0) ? d < BigInt(0) : d > BigInt(0)))
    .sort((a, b) => (abs(b[1]) > abs(a[1]) ? 1 : -1))
    .slice(0, 3)
    .map(([k]) => k);
}

/**
 * Lignes de la liste des transactions pour une adresse : une par actif dont le solde a bougé.
 * `filter` : "native" (SOL), un mint précis, ou "SPL" (tous les jetons).
 */
export function txToTransfers(
  tx: SolTx,
  signature: string,
  address: string,
  filter: string,
  explorerBase: string,
): Transfer[] {
  const { sol, tokens } = balanceChanges(tx);
  const failed = !!tx.meta?.err;
  const base = {
    chain: "solana" as const,
    txid: signature,
    time: iso(tx.blockTime),
    blockHeight: tx.slot,
    status: (failed ? "failed" : "confirmed") as Transfer["status"],
    explorerUrl: `${explorerBase}/tx/${signature}`,
  };
  const out: Transfer[] = [];
  if (filter === "native") {
    const d = sol.get(address) ?? BigInt(0);
    if (d !== BigInt(0)) {
      out.push({
        ...base,
        direction: d > BigInt(0) ? "in" : "out",
        asset: NATIVE_ASSET.solana.symbol,
        contract: null,
        raw: abs(d).toString(),
        decimals: 9,
        counterparties: opposite([...sol.entries()], address, d),
      });
    } else if (failed && tx.transaction.message.accountKeys.map(keyOf)[0] === address) {
      out.push({
        ...base,
        direction: "out",
        asset: NATIVE_ASSET.solana.symbol,
        contract: null,
        raw: "0",
        decimals: 9,
        counterparties: [],
      });
    }
    return out;
  }
  for (const t of tokens.values()) {
    if (t.owner !== address || t.delta === BigInt(0)) continue;
    if (filter !== "SPL" && t.mint !== filter) continue;
    const others = [...tokens.values()]
      .filter((o) => o.mint === t.mint)
      .map((o) => [o.owner, o.delta] as [string, bigint]);
    out.push({
      ...base,
      direction: t.delta > BigInt(0) ? "in" : "out",
      asset: mintLabel(t.mint),
      contract: t.mint,
      raw: abs(t.delta).toString(),
      decimals: t.decimals,
      counterparties: opposite(others, address, t.delta),
    });
  }
  return out;
}

/** Mouvements d'une transaction, lus dans ses instructions de transfert (y compris internes). */
export function txMovements(tx: SolTx): { movements: Movement[]; truncated: boolean } {
  const keys = tx.transaction.message.accountKeys.map(keyOf);
  const tokenAcc = new Map<string, { owner: string | null; mint: string; decimals: number }>();
  for (const b of [...(tx.meta?.preTokenBalances ?? []), ...(tx.meta?.postTokenBalances ?? [])]) {
    tokenAcc.set(keys[b.accountIndex], { owner: b.owner ?? null, mint: b.mint, decimals: b.uiTokenAmount.decimals });
  }
  const all = [
    ...tx.transaction.message.instructions,
    ...(tx.meta?.innerInstructions ?? []).flatMap((i) => i.instructions),
  ];
  const movements: Movement[] = [];
  for (const ins of all) {
    if (typeof ins.parsed !== "object" || !ins.parsed?.info) continue;
    const info = ins.parsed.info;
    const type = ins.parsed.type;
    const str = (k: string) => (typeof info[k] === "string" ? (info[k] as string) : null);
    if (ins.program === "system" && (type === "transfer" || type === "transferWithSeed")) {
      const lamports = info.lamports;
      if (typeof lamports !== "number" && typeof lamports !== "string") continue;
      movements.push({
        from: str("source"),
        to: str("destination"),
        asset: "SOL",
        contract: null,
        raw: String(lamports),
        decimals: 9,
      });
    } else if (
      (ins.program === "spl-token" || ins.program === "spl-token-2022") &&
      (type === "transfer" || type === "transferChecked")
    ) {
      const src = str("source");
      const dst = str("destination");
      const meta = (src && tokenAcc.get(src)) || (dst && tokenAcc.get(dst)) || null;
      const mint = str("mint") ?? meta?.mint ?? null;
      const ta = info.tokenAmount as { amount?: unknown; decimals?: unknown } | undefined;
      const raw = typeof info.amount === "string" ? info.amount : typeof ta?.amount === "string" ? ta.amount : null;
      if (!raw || !/^\d+$/.test(raw)) continue;
      const decimals = typeof ta?.decimals === "number" ? ta.decimals : (meta?.decimals ?? 0);
      const ownerOf = (acc: string | null) => (acc ? (tokenAcc.get(acc)?.owner ?? acc) : null);
      movements.push({
        from: ownerOf(src),
        to: ownerOf(dst),
        asset: mint ? mintLabel(mint) : "jeton inconnu",
        contract: mint,
        raw,
        decimals,
      });
    }
  }
  return { movements: movements.slice(0, 50), truncated: movements.length > 50 };
}

/* ---------- Pagination fusionnée sur plusieurs comptes ---------- */

type Sig = z.infer<typeof sigInfo> & { source: number };

/**
 * Fusionne les signatures de plusieurs comptes (portefeuille et comptes de jetons), du plus récent au plus ancien.
 * Ne retient que ce qui est sûr d'être dans l'ordre (au-dessus du créneau le plus récent parmi les fins de page),
 * puis limite à `max`. Renvoie les signatures retenues et la position suivante de chaque compte.
 */
export function mergeSignatures(pages: (Sig[] | null)[], befores: (string | null)[], limit: number, max: number) {
  const full = pages.map((p) => !!p && p.length >= limit);
  const cutoff = Math.max(...pages.map((p, i) => (p && full[i] ? p[p.length - 1].slot : -1)));
  const merged = pages
    .flatMap((p) => p ?? [])
    .filter((s) => s.slot >= cutoff)
    .sort((a, b) => b.slot - a.slot)
    .slice(0, max);
  const next: (string | null)[] = [...befores];
  const done: boolean[] = pages.map((p) => p === null);
  pages.forEach((p, i) => {
    if (!p) return;
    const taken = merged.filter((s) => s.source === i);
    if (taken.length) next[i] = taken[taken.length - 1].signature;
    if (!full[i] && taken.length === p.length) done[i] = true;
  });
  const seen = new Set<string>();
  const unique = merged.filter((s) => (seen.has(s.signature) ? false : (seen.add(s.signature), true)));
  return { sigs: unique, next, done };
}

/* ---------- Fournisseur ---------- */

export class SolanaRpcProvider implements ChainProvider {
  readonly id = "solana-rpc";
  readonly chain = "solana" as const;
  readonly assets: AssetOption[] = [
    { id: "native", label: "SOL", contract: null, decimals: 9 },
    { id: "USDT", label: "USDT (SPL)", contract: SOL_TOKENS.USDT.mint, decimals: 6 },
    { id: "USDC", label: "USDC (SPL)", contract: SOL_TOKENS.USDC.mint, decimals: 6 },
    { id: "SPL", label: "Tous les jetons SPL", contract: null, decimals: null },
  ];

  constructor(
    private readonly rpcBase: string,
    private readonly explorerBase: string,
    readonly sourceName: string,
  ) {}

  private async rpc(
    http: HttpGetter,
    address: string,
    ttlSeconds: number,
    method: string,
    params: unknown[],
  ): Promise<unknown> {
    // Identifiant fixe : la clé de cache dépend du corps de la requête.
    return unwrapRpc(
      await http.getJson(this.rpcBase, { ttlSeconds, address, body: { jsonrpc: "2.0", id: 1, method, params } }),
      this.sourceName,
    );
  }

  private async tokenAccounts(http: HttpGetter, owner: string, filter: { mint: string } | { programId: string }) {
    const r = await this.rpc(http, owner, 120, "getTokenAccountsByOwner", [owner, filter, { encoding: "jsonParsed" }]);
    const v = z
      .object({ value: z.array(z.unknown()) })
      .passthrough()
      .safeParse(r);
    if (!v.success) fail(this.sourceName, "comptes de jetons dans un format inattendu");
    return v.data.value.flatMap((x) => {
      const t = tokenAccount.safeParse(x);
      return t.success ? [{ pubkey: t.data.pubkey, ...t.data.account.data.parsed.info }] : [];
    });
  }

  private async signatures(
    http: HttpGetter,
    account: string,
    address: string,
    limit: number,
    before: string | null,
    ttl: number,
  ) {
    const r = await this.rpc(http, address, ttl, "getSignaturesForAddress", [
      account,
      { limit, ...(before ? { before } : {}) },
    ]);
    const v = z.array(sigInfo).safeParse(r);
    if (!v.success) fail(this.sourceName, "liste de signatures dans un format inattendu");
    return v.data;
  }

  private async transaction(http: HttpGetter, signature: string, address: string): Promise<SolTx | null> {
    const r = await this.rpc(http, address, 86400, "getTransaction", [
      signature,
      { encoding: "jsonParsed", maxSupportedTransactionVersion: 1, commitment: "finalized" },
    ]);
    if (r === null) return null;
    const t = solTxSchema.safeParse(r);
    if (!t.success) fail(this.sourceName, "transaction dans un format inattendu");
    return t.data;
  }

  private async stableBalances(address: string, http: HttpGetter) {
    const out: { symbol: "USDT" | "USDC"; raw: bigint }[] = [];
    for (const symbol of ["USDT", "USDC"] as const) {
      try {
        const accs = await this.tokenAccounts(http, address, { mint: SOL_TOKENS[symbol].mint });
        out.push({ symbol, raw: accs.reduce((n, a) => n + BigInt(a.tokenAmount.amount), BigInt(0)) });
      } catch {
        out.push({ symbol, raw: BigInt(0) });
      }
    }
    return out;
  }

  async getAddressSummary(address: string, http: HttpGetter): Promise<AddressSummary> {
    const bal = z
      .object({ value: z.number() })
      .passthrough()
      .safeParse(await this.rpc(http, address, 120, "getBalance", [address]));
    if (!bal.success) fail(this.sourceName, "solde dans un format inattendu");
    const stables = await this.stableBalances(address, http);
    const balances: AssetAmount[] = [
      { asset: "SOL", contract: null, raw: String(bal.data.value), decimals: 9 },
      ...stables.map((s) => ({
        asset: s.symbol,
        contract: SOL_TOKENS[s.symbol].mint,
        raw: s.raw.toString(),
        decimals: 6,
      })),
    ];

    let isContract: boolean | null = null;
    let tokenAccountOf: string | null = null;
    try {
      const info = z
        .object({
          value: z.object({ executable: z.boolean(), owner: z.string(), data: z.unknown() }).passthrough().nullable(),
        })
        .passthrough()
        .safeParse(await this.rpc(http, address, 86400, "getAccountInfo", [address, { encoding: "jsonParsed" }]));
      if (info.success) {
        isContract = info.data.value ? info.data.value.executable : false;
        if (info.data.value && TOKEN_PROGRAMS.includes(info.data.value.owner)) {
          const p = z
            .object({ parsed: z.object({ info: z.object({ owner: z.string() }).passthrough() }).passthrough() })
            .passthrough()
            .safeParse(info.data.value.data);
          if (p.success) tokenAccountOf = p.data.parsed.info.owner;
        }
      }
    } catch {
      isContract = null;
    }

    // Première activité : on remonte l'historique au plus 2 × 1 000 signatures.
    const latest = await this.signatures(http, address, address, 1, null, 120);
    let firstSeen: string | null = null;
    let firstSeenNote: string | null = null;
    let txCount: number | null = null;
    if (latest.length) {
      let before: string | null = null;
      let count = 0;
      for (let i = 0; i < 2; i++) {
        const page = await this.signatures(http, address, address, 1000, before, 3600);
        count += page.length;
        if (page.length < 1000) {
          firstSeen = iso(page.at(-1)?.blockTime ?? latest[0].blockTime);
          txCount = count;
          break;
        }
        before = page[page.length - 1].signature;
      }
      if (!firstSeen) firstSeenNote = "Plus de 2 000 transactions : date de première activité non déterminée";
    }

    return {
      chain: "solana",
      address,
      balances,
      txCount,
      tokenTransferCount: null,
      firstSeen,
      lastSeen: iso(latest[0]?.blockTime),
      firstSeenNote,
      isContract,
      providerTags: tokenAccountOf
        ? [
            {
              label: `Compte de jetons appartenant à ${tokenAccountOf} : consultez plutôt ce portefeuille`,
              source: this.sourceName,
            },
          ]
        : [],
      explorerUrl: `${this.explorerBase}/address/${address}`,
    };
  }

  async getTransaction(txid: string, http: HttpGetter): Promise<TxDetail | null> {
    const tx = await this.transaction(http, txid, `tx:${txid}`);
    if (!tx) return null;
    const { movements, truncated } = txMovements(tx);
    return {
      chain: "solana",
      txid,
      time: iso(tx.blockTime),
      blockHeight: tx.slot,
      status: tx.meta?.err ? "failed" : "confirmed",
      fee: tx.meta ? { asset: "SOL", contract: null, raw: String(tx.meta.fee), decimals: 9 } : null,
      explorerUrl: `${this.explorerBase}/tx/${txid}`,
      movements,
      truncated,
    };
  }

  async getTransfers(
    address: string,
    opts: { asset: string; cursor: string | null; onProgress?: ProgressFn },
    http: HttpGetter,
  ): Promise<TransferPage> {
    const asset = this.assets.find((a) => a.id === opts.asset);
    if (!asset) throw new UpstreamError(this.sourceName, null, `actif inconnu « ${opts.asset} »`);

    // Comptes à parcourir : le portefeuille (SOL), ses comptes de jetons (USDT, USDC, tous les jetons).
    let sources: string[];
    if (asset.id === "native") sources = [address];
    else if (asset.contract)
      sources = (await this.tokenAccounts(http, address, { mint: asset.contract }))
        .map((a) => a.pubkey)
        .slice(0, SOURCE_KEYS.length);
    else {
      const accs = (
        await Promise.all(TOKEN_PROGRAMS.map((programId) => this.tokenAccounts(http, address, { programId })))
      ).flat();
      sources = [address, ...accs.map((a) => a.pubkey).slice(0, MAX_TOKEN_ACCOUNTS)];
    }
    if (!sources.length) return { items: [], nextCursor: null };

    const state = opts.cursor ? decodeCursor(opts.cursor) : {};
    const befores = sources.map((_, i) =>
      state[SOURCE_KEYS[i]] && state[SOURCE_KEYS[i]] !== "x" ? state[SOURCE_KEYS[i]] : null,
    );
    const exhausted = sources.map((_, i) => state[SOURCE_KEYS[i]] === "x");
    const ttl = opts.cursor ? 3600 : 120;
    const pages = await Promise.all(
      sources.map(async (s, i) =>
        exhausted[i]
          ? null
          : (await this.signatures(http, s, address, SIG_LIMIT, befores[i], ttl)).map((x) => ({ ...x, source: i })),
      ),
    );
    const { sigs, next, done } = mergeSignatures(pages, befores, SIG_LIMIT, MAX_TX_PER_PAGE);

    const filter = asset.id === "native" ? "native" : (asset.contract ?? "SPL");
    const items: Transfer[] = [];
    opts.onProgress?.(0, sigs.length);
    for (const [k, s] of sigs.entries()) {
      const tx = await this.transaction(http, s.signature, address);
      if (tx) items.push(...txToTransfers(tx, s.signature, address, filter, this.explorerBase));
      opts.onProgress?.(k + 1, sigs.length);
    }

    const more = done.some((d) => !d);
    const cursor: Record<string, string> = {};
    sources.forEach((_, i) => (cursor[SOURCE_KEYS[i]] = done[i] ? "x" : (next[i] ?? "")));
    return { items, nextCursor: more && sigs.length ? encodeCursor(cursor) : null };
  }
}
