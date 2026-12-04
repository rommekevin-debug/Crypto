import { z } from "zod";
import { detectAddress } from "@/lib/chains/detect";
import { CHAINS, type Chain } from "@/lib/chains/types";

/**
 * Format du fichier d'étiquettes embarqué dans le site (src/data/labels.json),
 * produit par scripts/import-labels.mts à partir de sources publiques.
 * Chaque source garde sa provenance : URL, licence, date de récupération, empreinte SHA-256.
 */

export const LABEL_CATEGORIES = ["sanction", "plateforme", "arnaque", "melangeur", "pont", "echange", "jeux", "autre"] as const;
export type LabelCategory = (typeof LABEL_CATEGORIES)[number];
export const CERTAINTIES = ["etabli", "probable", "hypothese"] as const;

export const labelSourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  licence: z.string(),
  fetchedAt: z.string(),
  /** Date de publication déclarée par la source, si elle en donne une. */
  publishedAt: z.string().nullable(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  certainty: z.enum(CERTAINTIES),
  /** true : source officielle ou validée ; false : provenance non vérifiée (à confirmer par réquisition). */
  provenanceVerified: z.boolean(),
  note: z.string(),
  count: z.number().int(),
});
export type LabelSource = z.infer<typeof labelSourceSchema>;

/** [blockchain, adresse normalisée, libellé, catégorie, id de la source, référence dans la source] */
export const labelRowSchema = z.tuple([z.enum(CHAINS), z.string(), z.string(), z.enum(LABEL_CATEGORIES), z.string(), z.string().nullable()]);
export type LabelRow = z.infer<typeof labelRowSchema>;

export const labelsFileSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string().nullable(),
  sources: z.array(labelSourceSchema),
  entries: z.array(labelRowSchema),
});
export type LabelsFile = z.infer<typeof labelsFileSchema>;

/** Normalise une adresse ; null si elle n'appartient pas à une blockchain prise en charge. */
export function normalize(raw: string, expected?: Chain): { chain: Chain; address: string } | null {
  const d = detectAddress(raw.trim());
  if (!d.ok) return null;
  if (expected && d.chain !== expected) return null;
  return { chain: d.chain, address: d.address };
}

/* ------------------------------ OFAC SDN ------------------------------ */

const decode = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

const tag = (xml: string, name: string) => {
  const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml);
  return m ? decode(m[1]) : null;
};

/** Monnaie déclarée par l'OFAC → blockchain attendue (null : déduite du format de l'adresse). */
const OFAC_CURRENCY: Record<string, Chain | null> = { XBT: "bitcoin", LTC: "litecoin", ETH: "ethereum", TRX: "tron", SOL: "solana", USDT: null, USDC: null, ARB: null, BSC: null, ETC: null };

export interface OfacResult {
  publishedAt: string | null;
  rows: LabelRow[];
  rejected: { currency: string; value: string; uid: string }[];
}

/**
 * Extrait les « Digital Currency Address » de la liste SDN (XML officiel du Trésor américain).
 * Seules les adresses Bitcoin, Ethereum (et compatibles EVM) et Tron valides sont retenues.
 */
export function parseOfacSdn(xml: string): OfacResult {
  const pub = /<Publish_Date>(\d{2})\/(\d{2})\/(\d{4})<\/Publish_Date>/.exec(xml);
  const publishedAt = pub ? `${pub[3]}-${pub[1]}-${pub[2]}` : null;
  const rows: LabelRow[] = [];
  const rejected: OfacResult["rejected"] = [];
  const seen = new Set<string>();
  for (const m of xml.matchAll(/<sdnEntry>([\s\S]*?)<\/sdnEntry>/g)) {
    const entry = m[1];
    if (!entry.includes("Digital Currency Address")) continue;
    const uid = tag(entry, "uid") ?? "?";
    const name = [tag(entry, "firstName"), tag(entry, "lastName")].filter(Boolean).join(" ");
    const programs = [...entry.matchAll(/<program>([\s\S]*?)<\/program>/g)].map((p) => decode(p[1]));
    for (const idm of entry.matchAll(/<id>([\s\S]*?)<\/id>/g)) {
      const id = idm[1];
      const type = tag(id, "idType") ?? "";
      const cm = /^Digital Currency Address - (\S+)$/.exec(type);
      if (!cm) continue;
      const currency = cm[1];
      const value = tag(id, "idNumber") ?? "";
      if (!(currency in OFAC_CURRENCY)) continue; // autres blockchains (XMR, ZEC…) : non prises en charge
      const expected = OFAC_CURRENCY[currency] ?? undefined;
      const n = (expected === "litecoin" ? normalize(`litecoin:${value}`) : normalize(value, expected)) ?? normalize(value);
      if (!n) {
        rejected.push({ currency, value, uid });
        continue;
      }
      const key = `${n.chain}:${n.address}:${uid}`;
      if (seen.has(key)) continue;
      seen.add(key);
      // Erreur de saisie possible dans la liste (ex. adresse Tron déclarée « XBT ») : l'adresse est gardée, avec la mention.
      const declared =
        expected && expected !== n.chain
          ? ` — déclarée « ${currency} » par l'OFAC alors que l'adresse est au format ${n.chain} (erreur probable de la liste)`
          : OFAC_CURRENCY[currency] === null
            ? ` — adresse déclarée en ${currency}`
            : "";
      rows.push([n.chain, n.address, `${name} (programme ${programs.join(", ") || "?"})${declared}`, "sanction", "ofac-sdn", `SDN uid ${uid}`]);
    }
  }
  return { publishedAt, rows, rejected };
}

/* ------------------------- Listes libres (MIT) ------------------------- */

/** dawsbot/eth-labels : tableaux { address, nameTag }. */
export function parseDawsbot(json: unknown, category: LabelCategory, fallback: string, sourceId: string): LabelRow[] {
  const list = z.array(z.object({ address: z.string(), nameTag: z.string().nullable().optional() })).parse(json);
  const rows: LabelRow[] = [];
  for (const x of list) {
    const n = normalize(x.address, "ethereum");
    if (n) rows.push([n.chain, n.address, x.nameTag?.trim() || fallback, category, sourceId, null]);
  }
  return rows;
}

/** Étiquettes Etherscan retenues dans brianleect/etherscan-labels, et leur catégorie. */
export const ETHERSCAN_LABEL_CATEGORIES: Record<string, LabelCategory> = {
  binance: "plateforme",
  coinbase: "plateforme",
  kraken: "plateforme",
  kucoin: "plateforme",
  okx: "plateforme",
  huobi: "plateforme",
  bitfinex: "plateforme",
  upbit: "plateforme",
  "gate-io": "plateforme",
  "crypto-com": "plateforme",
  gemini: "plateforme",
  bitstamp: "plateforme",
  bittrex: "plateforme",
  poloniex: "plateforme",
  bithumb: "plateforme",
  ftx: "plateforme",
  hitbtc: "plateforme",
  bitmex: "plateforme",
  deribit: "plateforme",
  coinone: "plateforme",
  korbit: "plateforme",
  "zb-com": "plateforme",
  hotbit: "plateforme",
  liquid: "plateforme",
  ascendex: "plateforme",
  bitmart: "plateforme",
  latoken: "plateforme",
  changenow: "plateforme",
  "tornado-cash": "melangeur",
  "ethereum-mixer": "melangeur",
  bridge: "pont",
  dex: "echange",
  sushiswap: "echange",
  balancer: "echange",
  "curve-fi": "echange",
  kyberswap: "echange",
  "1inch": "echange",
  paraswap: "echange",
  pancakeswap: "echange",
  airswap: "echange",
  gambling: "jeux",
  "ofac-sanctions-lists": "sanction",
};

const PRIORITY: LabelCategory[] = ["sanction", "melangeur", "plateforme", "pont", "echange", "arnaque", "jeux", "autre"];

/** brianleect/etherscan-labels : { adresse: { name, labels[] } }. */
export function parseEtherscanLabels(json: unknown, sourceId: string): LabelRow[] {
  const map = z.record(z.string(), z.object({ name: z.string().nullable().optional(), labels: z.array(z.string()) })).parse(json);
  const rows: LabelRow[] = [];
  for (const [addr, v] of Object.entries(map)) {
    const tags = v.labels.filter((l) => l in ETHERSCAN_LABEL_CATEGORIES);
    if (tags.length === 0) continue;
    const n = normalize(addr, "ethereum");
    if (!n) continue;
    // Plusieurs étiquettes : la catégorie la plus utile à l'enquête l'emporte (sanction, mélangeur, plateforme, pont…).
    const category = tags.map((t) => ETHERSCAN_LABEL_CATEGORIES[t]).sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b))[0];
    rows.push([n.chain, n.address, v.name?.trim() || tags[0], category, sourceId, `étiquette Etherscan « ${tags.join(", ")} »`]);
  }
  return rows;
}
