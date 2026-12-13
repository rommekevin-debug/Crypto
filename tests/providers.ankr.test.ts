import { describe, expect, it } from "vitest";
import {
  AnkrProvider,
  decimalToRaw,
  parseAnkrTransferPage,
  parseAnkrTxPage,
  unwrapJsonRpc,
} from "@/lib/providers/ethereum/ankr";
import { decodeCursor } from "@/lib/providers/ethereum/blockscout";
import { type AuditEntry, createHttpGetter } from "@/lib/http/fetcher";
import { ProviderQueue } from "@/lib/http/ratelimit";
import type { HttpGetter } from "@/lib/providers/types";

const V = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const X = "0x1111111111111111111111111111111111111111";
const EXP = "https://bscscan.com";
const SRC = "Ankr (BNB Chain)";
const USDT = "0x55d398326f99059fF775485246999027B3197955";
const KEY = "jeton-secret-ankr-0123456789abcdef";

const rpc = (result: unknown) => ({ jsonrpc: "2.0", id: 1, result });

const tx = (over: Record<string, unknown> = {}) => ({
  blockNumber: "0x2faf080",
  blockchain: "bsc",
  from: X,
  to: V.toLowerCase(),
  hash: "0xabc",
  status: "0x1",
  timestamp: "0x692b50c0",
  value: "0xde0b6b3a7640000",
  ...over,
});

const transfer = (over: Record<string, unknown> = {}) => ({
  blockHeight: 50000000,
  blockchain: "bsc",
  contractAddress: USDT.toLowerCase(),
  fromAddress: V.toLowerCase(),
  toAddress: X,
  timestamp: 1764446400,
  tokenDecimals: 18,
  tokenName: "Tether USD",
  tokenSymbol: "USDT",
  transactionHash: "0xdef",
  value: "12.5",
  valueRawInteger: "12500000000000000000",
  ...over,
});

describe("Ankr : listes", () => {
  it("transaction entrante en BNB, date UTC, montant décodé de l'hexadécimal", () => {
    const p = parseAnkrTxPage(rpc({ transactions: [tx()] }), V, EXP, SRC, "bsc");
    expect(p.items[0]).toMatchObject({
      chain: "bsc",
      direction: "in",
      asset: "BNB",
      raw: "1000000000000000000",
      decimals: 18,
      status: "confirmed",
      time: "2025-11-29T20:00:00.000Z",
      blockHeight: 50000000,
      counterparties: [X],
      explorerUrl: `${EXP}/tx/0xabc`,
    });
    expect(p.nextCursor).toBeNull();
  });

  it("sortante échouée ; jeton de page suivant repris dans le curseur", () => {
    const p = parseAnkrTxPage(
      rpc({ transactions: [tx({ from: V, to: X, status: "0x0" })], nextPageToken: "tok-2" }),
      V,
      EXP,
      SRC,
      "bsc",
    );
    expect(p.items[0]).toMatchObject({ direction: "out", status: "failed", counterparties: [X] });
    expect(decodeCursor(p.nextCursor!)).toEqual({ token: "tok-2" });
  });

  it("transfert USDT sortant ; montant brut fourni", () => {
    const p = parseAnkrTransferPage(rpc({ transfers: [transfer()] }), V, EXP, SRC, "bsc", null);
    expect(p.items[0]).toMatchObject({
      direction: "out",
      asset: "USDT",
      contract: USDT.toLowerCase(),
      raw: "12500000000000000000",
      decimals: 18,
      counterparties: [X],
    });
  });

  it("montant brut absent : recalculé depuis le montant décimal", () => {
    const p = parseAnkrTransferPage(rpc({ transfers: [transfer({ valueRawInteger: "" })] }), V, EXP, SRC, "bsc", null);
    expect(p.items[0].raw).toBe("12500000000000000000");
    expect(decimalToRaw("0.000001", 6)).toBe("1");
    expect(decimalToRaw("3", 2)).toBe("300");
    expect(decimalToRaw("abc", 2)).toBe("0");
  });

  it("filtre par contrat, sans perdre la page suivante", () => {
    const other = transfer({ contractAddress: "0x2222222222222222222222222222222222222222", tokenSymbol: "USDT" });
    const p = parseAnkrTransferPage(rpc({ transfers: [other], nextPageToken: "t3" }), V, EXP, SRC, "bsc", USDT);
    expect(p.items).toHaveLength(0);
    expect(decodeCursor(p.nextCursor!)).toEqual({ token: "t3" });
  });

  it("erreur JSON-RPC : message lisible", () => {
    expect(() =>
      unwrapJsonRpc({ jsonrpc: "2.0", id: 1, error: { code: -32000, message: "invalid token" } }, SRC),
    ).toThrow(/clé d.accès absente, invalide ou refusée/);
  });
});

/** Faux client : répond selon la méthode JSON-RPC demandée, et note les appels. */
function fakeHttp(handler: (url: string, body: { method: string; params: unknown }) => unknown) {
  const calls: { url: string; body: { method: string; params: unknown } }[] = [];
  const http: HttpGetter = {
    async getJson(url, opts) {
      const body = opts.body as { method: string; params: unknown };
      calls.push({ url, body });
      return handler(url, body);
    },
  };
  return { http, calls };
}

const provider = () =>
  new AnkrProvider("https://rpc.ankr.com/multichain", KEY, "bsc", "https://bsc-dataseed.bnbchain.org", EXP, SRC, "bsc");

describe("Ankr : fournisseur", () => {
  it("historique par Ankr (réseau bsc), adresse dans le corps et non dans l'URL", async () => {
    const { http, calls } = fakeHttp(() => rpc({ transactions: [tx()] }));
    const p = await provider().getTransfers(V, { asset: "native", cursor: null }, http);
    expect(p.items).toHaveLength(1);
    expect(calls[0].url).toBe(`https://rpc.ankr.com/multichain/${KEY}`);
    expect(calls[0].url).not.toContain(V);
    expect(calls[0].body).toMatchObject({
      method: "ankr_getTransactionsByAddress",
      params: { blockchain: "bsc", address: V, descOrder: true },
    });
  });

  it("USDT : transferts de jetons filtrés sur le contrat officiel", async () => {
    const { http, calls } = fakeHttp(() => rpc({ transfers: [transfer(), transfer({ contractAddress: X })] }));
    const p = await provider().getTransfers(V, { asset: "USDT", cursor: null }, http);
    expect(p.items).toHaveLength(1);
    expect(calls[0].body.method).toBe("ankr_getTokenTransfers");
  });

  it("soldes et nature de l'adresse par le nœud public", async () => {
    const { http, calls } = fakeHttp((url, b) => {
      if (url.includes("ankr"))
        return rpc(b.method === "ankr_getTokenTransfers" ? { transfers: [] } : { transactions: [tx()] });
      if (b.method === "eth_getBalance") return rpc("0x16345785d8a0000");
      if (b.method === "eth_getCode") return rpc("0x");
      return rpc("0x" + (BigInt(12) * BigInt(10) ** BigInt(18)).toString(16).padStart(64, "0"));
    });
    const s = await provider().getAddressSummary(V, http);
    expect(s.balances[0]).toMatchObject({ asset: "BNB", raw: "100000000000000000" });
    expect(s.balances.find((b) => b.asset === "USDT")).toMatchObject({ raw: "12000000000000000000", decimals: 18 });
    expect(s.isContract).toBe(false);
    expect(s.firstSeen).toBe("2025-11-29T20:00:00.000Z");
    expect(s.explorerUrl).toBe(`${EXP}/address/${V}`);
    expect(calls.filter((c) => c.url.includes("bnbchain")).every((c) => !c.url.includes(V))).toBe(true);
  });

  it("détail d'une transaction : transfert USDT relevé dans les journaux", async () => {
    const pad = (a: string) => "0x" + a.toLowerCase().replace(/^0x/, "").padStart(64, "0");
    const { http } = fakeHttp((_u, b) => {
      if (b.method === "eth_getTransactionByHash")
        return rpc({ hash: "0xabc", from: V, to: USDT, value: "0x0", blockNumber: "0x10" });
      if (b.method === "eth_getTransactionReceipt")
        return rpc({
          status: "0x1",
          gasUsed: "0x5208",
          effectiveGasPrice: "0x3b9aca00",
          logs: [
            {
              address: USDT,
              topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", pad(V), pad(X)],
              data: pad("0x" + (BigInt(5) * BigInt(10) ** BigInt(18)).toString(16)),
            },
          ],
        });
      if (b.method === "eth_getBlockByNumber") return rpc({ timestamp: "0x692b50c0" });
      return rpc(null);
    });
    const t = await provider().getTransaction("0xabc", http);
    expect(t).toMatchObject({
      chain: "bsc",
      status: "confirmed",
      time: "2025-11-29T20:00:00.000Z",
      fee: { asset: "BNB", raw: "21000000000000" },
    });
    expect(t!.movements[0]).toMatchObject({
      asset: "USDT",
      raw: "5000000000000000000",
      decimals: 18,
      to: X.toLowerCase(),
    });
  });

  it("transaction inconnue : null", async () => {
    const { http } = fakeHttp(() => rpc(null));
    expect(await provider().getTransaction("0xabc", http)).toBeNull();
  });
});

describe("Journal : le jeton Ankr placé dans le chemin est masqué", () => {
  it("URL journalisée et clé de cache sans le jeton", async () => {
    const logged: AuditEntry[] = [];
    const http = createHttpGetter({
      cache: { get: async () => null, archive: async () => {}, put: async () => {} },
      audit: { log: async (e) => void logged.push(e) },
      queue: new ProviderQueue(0),
      source: SRC,
      chain: "bsc",
      secrets: [KEY],
      fetchImpl: (async () => new Response(JSON.stringify(rpc({ transactions: [] })), { status: 200 })) as typeof fetch,
    });
    await http.getJson(`https://rpc.ankr.com/multichain/${KEY}`, { ttlSeconds: 60, address: V, body: { method: "x" } });
    expect(logged[0].requestUrl).toContain("https://rpc.ankr.com/multichain/***");
    expect(JSON.stringify(logged)).not.toContain(KEY);
  });
});

describe("BNB Chain sans clé Ankr", () => {
  const noKey = () =>
    new AnkrProvider(
      "https://rpc.ankr.com/multichain",
      null,
      "bsc",
      "https://bsc-dataseed.bnbchain.org",
      EXP,
      SRC,
      "bsc",
    );

  it("fiche : soldes et nombre de transactions envoyées, sans appel à Ankr", async () => {
    const { http, calls } = fakeHttp((_u, b) => {
      if (b.method === "eth_getTransactionCount") return rpc("0x3");
      if (b.method === "eth_getCode") return rpc("0x");
      return rpc("0x0");
    });
    const s = await noKey().getAddressSummary(V, http);
    expect(s.firstSeen).toBeNull();
    expect(s.firstSeenNote).toContain("3 transactions envoyées");
    expect(calls.some((c) => c.url.includes("ankr"))).toBe(false);
  });

  it("analyse multi-réseaux : active si l'adresse a envoyé des transactions", async () => {
    const { http } = fakeHttp((_u, b) => rpc(b.method === "eth_getTransactionCount" ? "0x1" : "0x0"));
    expect((await noKey().getActivity(V, http)).active).toBe(true);
  });

  it("historique : message clair, sans requête", async () => {
    const { http, calls } = fakeHttp(() => rpc(null));
    await expect(noKey().getTransfers(V, { asset: "native", cursor: null }, http)).rejects.toThrow(/bscscan\.com/);
    expect(calls).toHaveLength(0);
  });
});
