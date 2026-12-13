/**
 * Vérification en conditions réelles : interroge les API publiques pour des adresses connues
 * et affiche les valeurs à comparer avec l'explorateur public.
 * Usage : npx tsx scripts/verify-live.mts
 */
import { formatFr } from "../src/lib/amounts";
import { MempoolProvider } from "../src/lib/providers/bitcoin/mempool";
import { BlockscoutProvider } from "../src/lib/providers/ethereum/blockscout";
import { TronGridProvider } from "../src/lib/providers/tron/trongrid";
import type { ChainProvider, HttpGetter } from "../src/lib/providers/types";

const http: HttpGetter = {
  async getJson(url) {
    const key = process.env.TRONGRID_API_KEY;
    let res: Response;
    for (let i = 0; ; i++) {
      res = await fetch(url, {
        headers: {
          accept: "application/json",
          ...(key && url.includes("trongrid") ? { "TRON-PRO-API-KEY": key } : {}),
        },
      });
      if (![429, 500, 502, 503].includes(res.status) || i >= 4) break;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
    if (!res.ok) throw new Error(`${res.status} ${new URL(url).pathname}`);
    return res.json();
  },
};

const cases: [ChainProvider, string, string][] = [
  [
    new MempoolProvider("https://mempool.space/api", "https://mempool.space"),
    "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
    "native",
  ],
  [
    new MempoolProvider("https://mempool.space/api", "https://mempool.space"),
    "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
    "native",
  ],
  [
    new BlockscoutProvider(
      "https://eth.blockscout.com",
      "https://eth.blockscout.com",
      process.env.BLOCKSCOUT_API_KEY ?? null,
    ),
    "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
    "USDT",
  ],
  [
    new TronGridProvider("https://api.trongrid.io", "https://tronscan.org/#"),
    "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81",
    "USDT",
  ],
];

for (const [p, addr, asset] of cases) {
  const s = await p.getAddressSummary(addr, http);
  const t = await p.getTransfers(addr, { asset, cursor: null }, http);
  console.log(`\n== ${p.sourceName} ${addr}`);
  console.log("  soldes   :", s.balances.map((b) => `${formatFr(b.raw, b.decimals)} ${b.asset}`).join(" | "));
  console.log("  nb tx    :", s.txCount, s.tokenTransferCount ? `(+${s.tokenTransferCount} transferts jetons)` : "");
  console.log("  première :", s.firstSeen ?? `— ${s.firstSeenNote ?? ""}`);
  console.log("  dernière :", s.lastSeen);
  console.log("  étiquettes source :", s.providerTags.map((x) => x.label).join(", ") || "—");
  const x = t.items[0];
  console.log(`  1re ligne (${asset}) : ${x.direction} ${formatFr(x.raw, x.decimals)} ${x.asset} ${x.time} ${x.txid}`);
  console.log("  explorateur :", s.explorerUrl);
}

// Contrôle croisé Tron : soldes lus directement sur un nœud Tron public indépendant de TronGrid (JSON-RPC).
{
  const rpc = async (method: string, params: unknown[]) => {
    const r = await fetch("https://tron-rpc.publicnode.com/jsonrpc", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    return BigInt(((await r.json()) as { result: string }).result).toString();
  };
  const hex = "8be1904f7e8d196ef670835e2893be5f75c1e63e"; // TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81
  const trx = await rpc("eth_getBalance", [`0x${hex}`, "latest"]);
  const usdt = await rpc("eth_call", [
    { to: "0xa614f803b6fd780986a42c78ec9c7f77e6ded13c", data: `0x70a08231${hex.padStart(64, "0")}` },
    "latest",
  ]);
  console.log(`\n== Nœud Tron public (publicnode.com) : ${formatFr(trx, 6)} TRX | ${formatFr(usdt, 6)} USDT`);
}
