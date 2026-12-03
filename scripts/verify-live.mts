/**
 * Vérification en conditions réelles : interroge les API publiques pour des adresses connues
 * et affiche les valeurs à comparer avec l'explorateur public.
 * Usage : npx tsx scripts/verify-live.mts
 */
import { formatFr } from "../src/lib/amounts";
import { MempoolProvider } from "../src/lib/providers/bitcoin/mempool";
import { BlockscoutProvider } from "../src/lib/providers/ethereum/blockscout";
import type { ChainProvider, HttpGetter } from "../src/lib/providers/types";

const http: HttpGetter = {
  async getJson(url) {
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`${res.status} ${new URL(url).pathname}`);
    return res.json();
  },
};

const cases: [ChainProvider, string, string][] = [
  [new MempoolProvider("https://mempool.space/api", "https://mempool.space"), "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "native"],
  [new MempoolProvider("https://mempool.space/api", "https://mempool.space"), "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq", "native"],
  [new BlockscoutProvider("https://eth.blockscout.com", "https://eth.blockscout.com", process.env.BLOCKSCOUT_API_KEY ?? null), "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045", "USDT"],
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
