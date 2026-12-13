/**
 * Index des grandes listes communautaires d'étiquettes (voir src/lib/labels/community.ts).
 * Usage : npx tsx scripts/import-community-labels.mts <dossier de sortie>
 * Lancé chaque semaine par GitHub Actions (.github/workflows/platforms.yml), publié sur la branche
 * « donnees-plateformes » dans etiquettes.json et e/*.json.
 *
 * Sources (licences vérifiées le 2026-12-10) :
 * - dawsbot/eth-labels, branche v1 (MIT) : étiquettes d'explorateurs (Etherscan, Basescan, Arbiscan…), 9 réseaux.
 * - brianleect/etherscan-labels (MIT) : étiquettes d'Etherscan, BscScan, Polygonscan, Arbiscan,
 *   Optimism, Snowtrace et FtmScan (2023).
 * - Forta, labelled-datasets (MIT) : hameçonnage et contrats malveillants (2023).
 * - MyEtherWallet, ethereum-lists (MIT) : adresses frauduleuses signalées (darklist).
 * - Ransomwhere (CC BY 4.0, Jack Cable, Zenodo 10.5281/zenodo.13999026) : adresses Bitcoin de paiement de rançons.
 * Toutes : « Probable », provenance non vérifiée, à confirmer par réquisition.
 */
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  type CommunityManifest,
  type CommunityRow,
  communityManifestSchema,
  dedupe,
  nameGenericPlatforms,
  type Network,
  networkLabel,
  parseDawsbotAccounts,
  parseEtherscanCombined,
  parseFortaContracts,
  parseFortaPhishing,
  parseMewDarklist,
  parseRansomwhere,
  type ShardRecord,
  toHex,
} from "../src/lib/labels/community";
import { LABEL_CATEGORIES, type LabelSource } from "../src/lib/labels/format";
import { digest, platformKey, SHARD_COUNT, shardName, split } from "../src/lib/platforms/format";

const out = process.argv[2];
if (!out) throw new Error("Usage : npx tsx scripts/import-community-labels.mts <dossier de sortie>");

const RAW = "https://raw.githubusercontent.com";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const now = new Date().toISOString();

async function get(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": "kryptoflux-import-labels" }, redirect: "follow" });
    if (res.ok) return res.text();
    if (attempt >= 3) throw new Error(`${url} : HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

/** Date du dernier changement d'un fichier dans un dépôt GitHub public (null si l'API ne répond pas). */
async function lastCommit(repo: string, branch: string, path: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/commits?sha=${branch}&path=${encodeURIComponent(path)}&per_page=1`,
      {
        headers: { "user-agent": "kryptoflux-import-labels", accept: "application/vnd.github+json" },
      },
    );
    if (!res.ok) return null;
    const [c] = (await res.json()) as { commit?: { committer?: { date?: string } } }[];
    return c?.commit?.committer?.date?.slice(0, 10) ?? null;
  } catch {
    return null;
  }
}

const sources: LabelSource[] = [];
const rows: CommunityRow[] = [];
const COMMON = { fetchedAt: now, certainty: "probable" as const, provenanceVerified: false };

/** Une source injoignable n'empêche pas les autres d'être publiées ; dawsbot (la plus riche) est obligatoire. */
async function source(
  meta: Omit<LabelSource, "count" | "sha256" | "fetchedAt" | "certainty" | "provenanceVerified">,
  parse: (text: string) => CommunityRow[],
  required = false,
) {
  try {
    const text = await get(meta.url);
    const r = parse(text);
    if (required && r.length < 50_000) throw new Error(`seulement ${r.length} étiquettes (format modifié ?)`);
    sources.push({ ...meta, ...COMMON, sha256: sha(text), count: r.length });
    rows.push(...r);
    console.log(`${meta.name} : ${r.length} étiquettes`);
  } catch (e) {
    if (required) throw e;
    console.warn(`⚠ ${meta.name} : ignorée (${e instanceof Error ? e.message : e})`);
  }
}

// 1. dawsbot/eth-labels v1 — la plus récente, prioritaire en cas de doublon.
await source(
  {
    id: "dawsbot-v1",
    name: "dawsbot/eth-labels — étiquettes d'explorateurs, 9 réseaux",
    url: `${RAW}/dawsbot/eth-labels/v1/data/csv/accounts.csv`,
    licence: "MIT",
    publishedAt: await lastCommit("dawsbot/eth-labels", "v1", "data/csv/accounts.csv"),
    note: "Liste communautaire reprenant les étiquettes publiques des explorateurs (Etherscan, Basescan, Arbiscan…). Provenance non vérifiée : à confirmer par réquisition.",
  },
  (t) => parseDawsbotAccounts(t, "dawsbot-v1"),
  true,
);

// 2. brianleect/etherscan-labels, un fichier par explorateur.
const EXPLORERS: [string, string, Network][] = [
  ["etherscan", "Etherscan", "ethereum"],
  ["bscscan", "BscScan", "bsc"],
  ["polygonscan", "Polygonscan", "polygon"],
  ["arbiscan", "Arbiscan", "arbitrum"],
  ["optimism", "Optimism Explorer", "optimism"],
  ["avalanche", "Snowtrace", "avalanche"],
  ["ftmscan", "FtmScan", "fantom"],
];
for (const [dir, explorer, net] of EXPLORERS) {
  const id = dir === "etherscan" ? "etherscan-labels" : `etherscan-labels-${dir}`;
  await source(
    {
      id,
      name: `brianleect/etherscan-labels — ${explorer} (${networkLabel(net)})`,
      url: `${RAW}/brianleect/etherscan-labels/main/data/${dir}/combined/combinedAllLabels.json`,
      licence: "MIT",
      publishedAt: "2023",
      note: `Liste communautaire extraite de ${explorer} (2023). Provenance non vérifiée : à confirmer par réquisition.`,
    },
    (t) => parseEtherscanCombined(JSON.parse(t), net, id),
  );
}

// 3. Forta labelled-datasets
const FORTA = `${RAW}/forta-network/labelled-datasets/main/labels`;
const FORTA_NOTE =
  "Jeu de données de la fondation Forta (2023), repris en partie d'Etherscan. Provenance non vérifiée : à confirmer par réquisition.";
await source(
  {
    id: "forta-phishing",
    name: "Forta — adresses d'hameçonnage",
    url: `${FORTA}/1/phishing_scams.csv`,
    licence: "MIT",
    publishedAt: "2023",
    note: FORTA_NOTE,
  },
  (t) => parseFortaPhishing(t, "forta-phishing"),
);
await source(
  {
    id: "forta-malicious",
    name: "Forta — étiquettes malveillantes",
    url: `${FORTA}/1/etherscan_malicious_labels.csv`,
    licence: "MIT",
    publishedAt: "2023",
    note: FORTA_NOTE,
  },
  (t) => parseFortaPhishing(t, "forta-malicious"),
);
await source(
  {
    id: "forta-contracts",
    name: "Forta — contrats malveillants et leurs créateurs (Ethereum)",
    url: `${FORTA}/1/malicious_smart_contracts.csv`,
    licence: "MIT",
    publishedAt: "2023",
    note: FORTA_NOTE,
  },
  (t) => parseFortaContracts(t, "ethereum", "forta-contracts"),
);
await source(
  {
    id: "forta-contracts-optimism",
    name: "Forta — contrats malveillants et leurs créateurs (Optimism)",
    url: `${FORTA}/10/malicious_smart_contracts.csv`,
    licence: "MIT",
    publishedAt: "2023",
    note: FORTA_NOTE,
  },
  (t) => parseFortaContracts(t, "optimism", "forta-contracts-optimism"),
);

// 4. MyEtherWallet darklist
await source(
  {
    id: "mew-darklist",
    name: "MyEtherWallet — adresses frauduleuses signalées",
    url: `${RAW}/MyEtherWallet/ethereum-lists/master/src/addresses/addresses-darklist.json`,
    licence: "MIT",
    publishedAt: await lastCommit("MyEtherWallet/ethereum-lists", "master", "src/addresses/addresses-darklist.json"),
    note: "Adresses signalées au portefeuille MyEtherWallet (hameçonnage, escroqueries). Provenance non vérifiée : à confirmer par réquisition.",
  },
  (t) => parseMewDarklist(JSON.parse(t), "mew-darklist"),
);

// 5. Ransomwhere (CC BY 4.0)
await source(
  {
    id: "ransomwhere",
    name: "Ransomwhere — adresses de paiement de rançongiciels (Jack Cable)",
    url: "https://zenodo.org/records/13999026/files/ransomwhere.json?download=1",
    licence: "CC BY 4.0 — Jack Cable, Ransomwhere, Zenodo, doi:10.5281/zenodo.13999026",
    publishedAt: "2024-10-27",
    note: "Jeu de données participatif : adresses signalées par des victimes, des entreprises ou des chercheurs comme ayant reçu des rançons. Provenance non vérifiée : à confirmer par réquisition.",
  },
  (t) => parseRansomwhere(JSON.parse(t), "ransomwhere"),
);

// Index en tranches
const unique = dedupe(nameGenericPlatforms(rows));
const srcIndex = new Map(sources.map((s, i) => [s.id, i]));
const catIndex = new Map(LABEL_CATEGORIES.map((c, i) => [c, i]));
const shards: ShardRecord[][] = Array.from({ length: SHARD_COUNT }, () => []);
for (const [net, address, label, category, sourceId, ref] of unique) {
  const { shard, key } = split(await digest(platformKey(address)));
  shards[shard].push([toHex(key), net, label, catIndex.get(category)!, srcIndex.get(sourceId)!, ref]);
}
rmSync(join(out, "e"), { recursive: true, force: true });
mkdirSync(join(out, "e"), { recursive: true });
let biggest = 0;
for (let i = 0; i < SHARD_COUNT; i++) {
  const list = shards[i].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const text = JSON.stringify(list);
  biggest = Math.max(biggest, text.length);
  writeFileSync(join(out, "e", `${shardName(i)}.json`), text);
}
const manifest: CommunityManifest = communityManifestSchema.parse({
  version: 1,
  generatedAt: now,
  shardBits: 12,
  categories: [...LABEL_CATEGORIES],
  sources,
  total: unique.length,
});
writeFileSync(join(out, "etiquettes.json"), JSON.stringify(manifest, null, 1));
const perNet = new Map<string, number>();
for (const r of unique) perNet.set(r[0], (perNet.get(r[0]) ?? 0) + 1);
console.log(
  `Total : ${unique.length} étiquettes (${rows.length - unique.length} doublons écartés), plus grosse tranche ${(biggest / 1024).toFixed(1)} ko`,
);
console.log([...perNet].map(([n, c]) => `${n} ${c}`).join(", "));
