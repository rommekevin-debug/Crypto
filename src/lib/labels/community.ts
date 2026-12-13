import { z } from "zod";
import { detectAddress } from "@/lib/chains/detect";
import { type Chain, CHAIN_LABELS, CHAINS } from "@/lib/chains/types";
import { platformKey } from "@/lib/platforms/format";
import { LABEL_CATEGORIES, type LabelCategory, labelSourceSchema } from "./format";

/**
 * Grandes listes communautaires d'étiquettes (licences MIT et CC BY), trop volumineuses pour être
 * embarquées dans le site : environ 200 000 adresses sur une dizaine de réseaux.
 *
 * Construites chaque semaine par scripts/import-community-labels.mts et publiées sur la branche
 * « donnees-plateformes », à côté des listes officielles. Même découpage que l'index des plateformes :
 * l'empreinte SHA-256 de l'adresse choisit l'une des 4 096 tranches (12 premiers bits), et le serveur
 * ne télécharge que la tranche utile (quelques ko). Les adresses n'apparaissent pas en clair et
 * l'adresse consultée ne quitte jamais le serveur.
 */

/** Réseaux des listes : ceux de Kryptoflux, plus quelques réseaux compatibles Ethereum qu'il ne lit pas. */
export const EXTRA_NETWORKS = { worldchain: "World Chain", celo: "Celo", gnosis: "Gnosis", fantom: "Fantom" } as const;
export type Network = Chain | keyof typeof EXTRA_NETWORKS;
export const NETWORKS = [...CHAINS, ...(Object.keys(EXTRA_NETWORKS) as (keyof typeof EXTRA_NETWORKS)[])] as const;
export const networkLabel = (n: Network) =>
  n in EXTRA_NETWORKS ? EXTRA_NETWORKS[n as keyof typeof EXTRA_NETWORKS] : CHAIN_LABELS[n as Chain];
/** Réseaux où une même adresse 0x peut exister. */
export const EVM_NETWORKS: readonly Network[] = [
  "ethereum",
  "base",
  "arbitrum",
  "optimism",
  "polygon",
  "avalanche",
  "bsc",
  "worldchain",
  "celo",
  "gnosis",
  "fantom",
];

/** Identifiants de réseau (chainId) utilisés par dawsbot/eth-labels. */
export const CHAIN_IDS: Record<string, Network> = {
  "1": "ethereum",
  "10": "optimism",
  "56": "bsc",
  "100": "gnosis",
  "137": "polygon",
  "250": "fantom",
  "480": "worldchain",
  "8453": "base",
  "42161": "arbitrum",
  "42220": "celo",
  "43114": "avalanche",
};

/** [réseau, adresse normalisée, libellé, catégorie, id de la source, référence dans la source] */
export type CommunityRow = [Network, string, string, LabelCategory, string, string | null];

export const communityManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  shardBits: z.literal(12),
  categories: z.array(z.enum(LABEL_CATEGORIES)),
  sources: z.array(labelSourceSchema),
  total: z.number().int(),
});
export type CommunityManifest = z.infer<typeof communityManifestSchema>;

/** Enregistrement d'une tranche : [clé (10 caractères hexadécimaux), réseau, libellé, n° de catégorie, n° de source, référence]. */
export const shardRecordSchema = z.tuple([
  z.string().regex(/^[0-9a-f]{10}$/),
  z.enum(NETWORKS),
  z.string(),
  z.number().int().min(0),
  z.number().int().min(0),
  z.string().nullable(),
]);
export const shardSchema = z.array(shardRecordSchema);
export type ShardRecord = z.infer<typeof shardRecordSchema>;

/** Clé d'un enregistrement (5 octets) en hexadécimal ; sans Buffer, pour fonctionner aussi dans la version locale. */
export const toHex = (key: Uint8Array) => Array.from(key, (b) => b.toString(16).padStart(2, "0")).join("");

/** Clé de recherche : même empreinte que l'index des plateformes (adresses 0x en minuscules). */
export { platformKey as communityKey };

/* ------------------------------ Classement ------------------------------ */

/** Plateformes centralisées : étiquette d'explorateur → nom commercial. */
const EXCHANGES: Record<string, string> = {
  binance: "Binance",
  coinbase: "Coinbase",
  kraken: "Kraken",
  okx: "OKX",
  huobi: "HTX (Huobi)",
  htx: "HTX (Huobi)",
  gate: "Gate",
  "gate-io": "Gate",
  kucoin: "KuCoin",
  bybit: "Bybit",
  bitget: "Bitget",
  bitfinex: "Bitfinex",
  "crypto-com": "Crypto.com",
  coinex: "CoinEx",
  bingx: "BingX",
  bitmart: "BitMart",
  bitvavo: "Bitvavo",
  mexc: "MEXC",
  deribit: "Deribit",
  bithumb: "Bithumb",
  upbit: "Upbit",
  bitstamp: "Bitstamp",
  gemini: "Gemini",
  poloniex: "Poloniex",
  bittrex: "Bittrex",
  ftx: "FTX",
  hitbtc: "HitBTC",
  bitmex: "BitMEX",
  coinone: "Coinone",
  korbit: "Korbit",
  "zb-com": "ZB.com",
  hotbit: "Hotbit",
  liquid: "Liquid",
  ascendex: "AscendEX",
  latoken: "LATOKEN",
  changenow: "ChangeNOW",
  bilaxy: "Bilaxy",
  nexo: "Nexo",
  coindcx: "CoinDCX",
  coinspot: "CoinSpot",
  coinsquare: "Coinsquare",
  coinw: "CoinW",
  "hoo-com": "Hoo",
  "celsius-network": "Celsius",
  blockfi: "BlockFi",
  coinhako: "Coinhako",
  coinmetro: "Coinmetro",
  btcturk: "BtcTurk",
  paribu: "Paribu",
  indodax: "Indodax",
  "gmo-coin": "GMO Coin",
  bitbank: "bitbank",
  bitflyer: "bitFlyer",
  coincheck: "Coincheck",
  coinjar: "CoinJar",
  coinlist: "CoinList",
  "coin-list": "CoinList",
  phemex: "Phemex",
  uphold: "Uphold",
  wirex: "Wirex",
  revolut: "Revolut",
  etoro: "eToro",
  bitbuy: "Bitbuy",
  "cex-io": "CEX.IO",
  bigone: "BigONE",
  digifinex: "DigiFinex",
  btse: "BTSE",
  woo: "WOO X",
  "lcx-ag": "LCX",
  maskex: "MaskEX",
  "bitcoin-suisse": "Bitcoin Suisse",
  coinbit: "Coinbit",
  cobinhood: "Cobinhood",
  "coss-io": "COSS",
  quadrigacx: "QuadrigaCX",
  yunbi: "Yunbi",
  remitano: "Remitano",
  "blofin-exchange": "BloFin",
  firi: "Firi",
  tidex: "Tidex",
  kanga: "Kanga",
  fastex: "Fastex",
  "delta-exchange": "Delta Exchange",
  coinstore: "Coinstore",
  catex: "Catex",
  allbit: "Allbit",
  bitkan: "BitKan",
  crex24: "CREX24",
  "dex-trade": "Dex-Trade",
  coinzix: "Coinzix",
  "digital-surge": "Digital Surge",
  shakepay: "Shakepay",
  coinsbit: "Coinsbit",
  bgogo: "Bgogo",
  abcc: "ABCC",
  azbit: "Azbit",
  difx: "DIFX",
  topbtc: "TopBTC",
  "altcoin-trader": "AltCoinTrader",
  coinmarketfeed: "CoinMarketFeed",
  bitvenus: "BitVenus",
  "canary-exchange": "Canary Exchange",
  "trade-io": "Trade.io",
  bullish: "Bullish",
  "anchorage-digital": "Anchorage Digital",
  anchorage: "Anchorage Digital",
  copper: "Copper",
  bitgo: "BitGo",
  cobo: "Cobo",
  paxos: "Paxos",
  circle: "Circle",
  tether: "Tether",
  "galaxy-digital": "Galaxy Digital",
  wintermute: "Wintermute",
  "alameda-research": "Alameda Research",
};

/** Noms de plateformes reconnus au début d'un libellé d'explorateur (« Binance 14 », « Kraken: Hot Wallet »). */
const EXCHANGE_NAME = new RegExp(
  `^(${[
    "Binance",
    "Coinbase",
    "Kraken",
    "OKX",
    "OKEx",
    "HTX",
    "Huobi",
    "Gate\\.io",
    "Gate",
    "KuCoin",
    "Bybit",
    "Bitget",
    "Bitfinex",
    "Crypto\\.com",
    "CoinEx",
    "BingX",
    "BitMart",
    "Bitvavo",
    "MEXC",
    "mexc\\.com",
    "Deribit",
    "Bithumb",
    "Upbit",
    "Bitstamp",
    "Gemini",
    "Poloniex",
    "Bittrex",
    "FTX",
    "HitBTC",
    "BitMEX",
    "Bitpanda",
    "LBank",
    "XT\\.com",
    "Bitso",
    "Luno",
    "Bitkub",
    "WhiteBIT",
    "Toobit",
    "Phemex",
    "Nexo",
  ].join("|")})\\b`,
  "i",
);

const MIXERS = new Set(["tornado-cash", "mixer", "ethereum-mixer", "typhoon-cash", "typhoon-network"]);
const FRAUD = new Set([
  "phish-hack",
  "heist",
  "exploit",
  "scam",
  "compromised",
  "spam-token",
  "something-fishy",
  "high-risk",
  "flagged-by-sec",
  "cpimp-attack",
  "brand-infringement",
  "fraud-proof",
  "parity-bug",
]);
const BRIDGES = new Set([
  "bridge",
  "optimism-bridge",
  "wormhole",
  "hop-protocol",
  "across-protocol",
  "stargate",
  "synapse",
  "celer-network",
  "connext",
  "axelar",
  "layerzero",
  "debridge",
  "allbridge",
  "interoperability-cross-chain",
  "cross-chain",
  "xy-finance",
  "everclear",
  "optics",
  "anyswap",
  "nitro",
  "rhino-fi",
  "polygon-bridge",
]);
const DEXES = new Set([
  "dex",
  "sushiswap",
  "balancer",
  "curve-fi",
  "curve-finance",
  "kyberswap",
  "1inch",
  "paraswap",
  "pancakeswap",
  "airswap",
  "uniswap",
  "bscswap",
  "burgerswap",
  "0x-protocol",
  "bancor",
  "cow-protocol",
  "trader-joe",
  "camelot",
  "velora",
  "openocean",
  "maverick",
  "mdex",
  "ambient",
  "spiritswap",
  "spookyswap",
  "pangolin",
  "ubeswap",
  "dex-ag",
  "idex",
  "loopring",
  "tokenlon",
  "dydx",
  "sudoswap",
  "clipper",
  "switcheo",
  "shapeshift",
]);
const GAMBLING = new Set(["gambling", "fomo3d", "etheroll", "zethr", "prediction"]);
const SANCTIONS = new Set(["ofac-sanctions-lists", "ofac-sanctioned"]);

/** Libellés lisibles des étiquettes sans nom les plus fréquentes. */
const SLUG_FR: Record<string, string> = {
  "friend-tech-users": "Utilisateur de friend.tech (réseau social)",
  "genesis-address": "Adresse du bloc de genèse d'Ethereum (2015)",
  "airdrop-hunter": "Chasseur de distributions gratuites (airdrop)",
  "mev-bot": "Robot MEV (arbitrage automatique)",
  "mev-builder": "Constructeur de blocs (MEV)",
  "backrunning-bot": "Robot d'arbitrage",
  "backrunning-bots": "Robot d'arbitrage",
  endaoment: "Organisation caritative (Endaoment)",
  nonprofit: "Organisation à but non lucratif",
  charity: "Organisation caritative",
  donate: "Adresse de dons",
  "contract-deployer": "Créateur de contrats",
  "token-contract": "Contrat de jeton",
  "old-contract": "Ancien contrat",
  "proposer-fee-recipient": "Bénéficiaire des frais d'un validateur",
  validator: "Validateur",
  "bridged-token": "Jeton transféré d'un autre réseau",
  burn: "Adresse de destruction (burn)",
  mining: "Minage",
  "ico-wallets": "Portefeuille de levée de fonds (ICO)",
  "token-sale": "Vente de jetons",
  multisig: "Portefeuille multisignature",
  "multisig-owner": "Titulaire d'un portefeuille multisignature",
  "erc-4337-bundler": "Relais de comptes intelligents (ERC-4337)",
  paymaster: "Payeur de frais (ERC-4337)",
  "hot-wallet": "Portefeuille chaud",
  "cold-wallet": "Portefeuille froid",
  "sybil-delegate": "Délégué de vote (compte multiple suspecté)",
  "maker-vault-owner": "Titulaire d'un coffre Maker",
  "avs-operator": "Opérateur EigenLayer",
  "buidlguidl-builders": "Développeur BuidlGuidl",
  "protocol-guild-member": "Membre du Protocol Guild",
  "retropgf-recipient": "Bénéficiaire de subventions Optimism",
  "gitcoin-grants": "Bénéficiaire Gitcoin Grants",
  "fiat-gateway": "Passerelle euro / crypto",
  otc: "Courtier de gré à gré (OTC)",
  staking: "Mise en réserve (staking)",
  "liquid-staking": "Mise en réserve liquide (staking)",
  "wrapped-bitcoin": "Bitcoin encapsulé (WBTC)",
  "wbtc-merchant": "Marchand WBTC",
  stablecoin: "Cryptomonnaie stable",
  deprecated: "Contrat abandonné",
};

const PRIORITY: LabelCategory[] = [
  "sanction",
  "melangeur",
  "arnaque",
  "plateforme",
  "pont",
  "echange",
  "jeux",
  "autre",
];

/**
 * Les étiquettes « sanction » des explorateurs ne font pas foi (Tornado Cash, par exemple, a été retiré de la
 * liste OFAC en mars 2025) : seule la liste officielle, embarquée dans le site, donne la catégorie « sanction ».
 */
function slugCategory(slug: string): LabelCategory {
  if (MIXERS.has(slug)) return "melangeur";
  if (FRAUD.has(slug) || slug.endsWith("-exploit")) return "arnaque";
  if (slug === "exchange" || slug in EXCHANGES) return "plateforme";
  if (BRIDGES.has(slug)) return "pont";
  if (DEXES.has(slug)) return "echange";
  if (GAMBLING.has(slug)) return "jeux";
  return "autre";
}

const humanize = (slug: string) => SLUG_FR[slug] ?? `Étiquette d'explorateur « ${slug} »`;
const cleanTag = (t: string | null | undefined) => {
  const s = (t ?? "").trim();
  return !s || /^null$/i.test(s) || /^Sum of \d+ Accounts?$/i.test(s) ? "" : s;
};

/**
 * Catégorie et libellé d'une adresse à partir de ses étiquettes d'explorateur (« exchange », « phish-hack »…)
 * et de son nom (« Coinbase 181 », « Bitget Dep: 0x… »). La catégorie la plus utile à l'enquête l'emporte.
 */
export function classify(
  slugs: string[],
  nameTag: string | null | undefined,
): { category: LabelCategory; label: string } {
  const name = cleanTag(nameTag);
  // « Binance Dep: 0x… » : adresse de dépôt d'un client (le nom compte plus que l'étiquette, parfois erronée).
  const dep = /^(.+?)\s+Dep(?:osit)?\s*:/i.exec(name);
  const cats = slugs.map(slugCategory);
  if (dep && !cats.some((c) => c === "sanction" || c === "melangeur" || c === "arnaque"))
    return { category: "plateforme", label: `${dep[1].trim()} — adresse de dépôt d'un client` };
  if (name && EXCHANGE_NAME.test(name) && !cats.some((c) => c !== "plateforme" && c !== "autre"))
    cats.push("plateforme");
  const category = cats.length ? [...cats].sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b))[0] : "autre";
  const sanctioned = slugs.some((s) => SANCTIONS.has(s));
  if (sanctioned && category === "autre")
    return {
      category,
      label: `${name ? `${name} — ` : ""}sanction OFAC signalée par l'explorateur, à vérifier sur la liste officielle`,
    };
  if (name) return { category, label: name };
  const exchange = slugs.find((s) => s in EXCHANGES);
  if (category === "plateforme")
    return { category, label: exchange ? EXCHANGES[exchange] : "Plateforme d'échange (nom inconnu)" };
  const meaningful =
    slugs.find((s) => slugCategory(s) === category && s in SLUG_FR) ??
    slugs.find((s) => slugCategory(s) === category) ??
    slugs[0];
  if (category === "arnaque" && !(meaningful in SLUG_FR))
    return { category, label: `Fraude ou piratage signalé (« ${meaningful} »)` };
  return { category, label: meaningful ? humanize(meaningful) : "Adresse étiquetée" };
}

/* ------------------------------- Lecture ------------------------------- */

function normalizeFor(net: Network, raw: string): string | null {
  const d = detectAddress(raw.trim());
  if (!d.ok) return null;
  if (EVM_NETWORKS.includes(net)) return d.kind === "evm" ? d.address : null;
  return d.chain === net ? d.address : null;
}

/** Ligne CSV simple (champs éventuellement entre guillemets). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

/** Regroupe les étiquettes d'une même adresse (une ligne par étiquette dans les sources) puis les classe. */
function grouped(
  items: { net: Network; address: string; slug: string; name: string }[],
  sourceId: string,
): CommunityRow[] {
  const by = new Map<string, { net: Network; address: string; slugs: Set<string>; names: string[] }>();
  for (const x of items) {
    const k = `${x.net}:${x.address.toLowerCase()}`;
    const g = by.get(k) ?? { net: x.net, address: x.address, slugs: new Set<string>(), names: [] };
    if (x.slug) g.slugs.add(x.slug);
    const n = cleanTag(x.name);
    if (n && !g.names.includes(n)) g.names.push(n);
    by.set(k, g);
  }
  const rows: CommunityRow[] = [];
  for (const g of by.values()) {
    const slugs = [...g.slugs];
    const ref = slugs.length ? `étiquette${slugs.length > 1 ? "s" : ""} d'explorateur « ${slugs.join(", ")} »` : null;
    const names = g.names.length ? g.names : [""];
    for (const n of names.slice(0, 3)) {
      const { category, label } = classify(slugs, n);
      rows.push([g.net, g.address, label, category, sourceId, ref]);
    }
  }
  return rows;
}

/** dawsbot/eth-labels (branche v1) : data/csv/accounts.csv — address, chainId, label, nameTag. */
export function parseDawsbotAccounts(csv: string, sourceId: string): CommunityRow[] {
  const items: { net: Network; address: string; slug: string; name: string }[] = [];
  for (const r of parseCsv(csv)) {
    const net = CHAIN_IDS[r.chainId?.trim()];
    if (!net) continue;
    const address = normalizeFor(net, r.address ?? "");
    if (!address) continue;
    items.push({ net, address, slug: (r.label ?? "").trim(), name: r.nameTag ?? "" });
  }
  return grouped(items, sourceId);
}

/** brianleect/etherscan-labels : { adresse: { name, labels[] } }, un fichier par explorateur. */
export function parseEtherscanCombined(json: unknown, net: Network, sourceId: string): CommunityRow[] {
  const map = z
    .record(z.string(), z.object({ name: z.string().nullable().optional(), labels: z.array(z.string()).default([]) }))
    .parse(json);
  const rows: CommunityRow[] = [];
  for (const [addr, v] of Object.entries(map)) {
    const address = normalizeFor(net, addr);
    if (!address) continue;
    const name = cleanTag(v.name);
    if (!name && !v.labels.length) continue;
    const { category, label } = classify(v.labels, name);
    rows.push([
      net,
      address,
      label,
      category,
      sourceId,
      v.labels.length ? `étiquette${v.labels.length > 1 ? "s" : ""} d'explorateur « ${v.labels.join(", ")} »` : null,
    ]);
  }
  return rows;
}

/** Forta labelled-datasets : hameçonnage (phishing_scams.csv, etherscan_malicious_labels.csv). */
export function parseFortaPhishing(csv: string, sourceId: string): CommunityRow[] {
  const rows: CommunityRow[] = [];
  for (const r of parseCsv(csv)) {
    const address = normalizeFor("ethereum", r.address || r.banned_address || "");
    if (!address) continue;
    const tag = cleanTag(r.etherscan_tag || r.wallet_tag);
    rows.push([
      "ethereum",
      address,
      tag ? `Hameçonnage ou piratage signalé (« ${tag} »)` : "Hameçonnage ou piratage signalé",
      "arnaque",
      sourceId,
      cleanTag(r.etherscan_labels || r.data_source) || null,
    ]);
  }
  return rows;
}

/** Forta labelled-datasets : contrats malveillants et leurs créateurs (malicious_smart_contracts.csv). */
export function parseFortaContracts(csv: string, net: Network, sourceId: string): CommunityRow[] {
  const rows: CommunityRow[] = [];
  for (const r of parseCsv(csv)) {
    const contract = normalizeFor(net, r.contract_address ?? "");
    const tag = cleanTag(r.contract_tag);
    if (contract)
      rows.push([
        net,
        contract,
        tag ? `Contrat malveillant : ${tag}` : "Contrat malveillant",
        "arnaque",
        sourceId,
        cleanTag(r.source) || null,
      ]);
    const creator = normalizeFor(net, r.contract_creator ?? "");
    const ctag = cleanTag(r.contract_creator_tag);
    if (creator)
      rows.push([
        net,
        creator,
        ctag ? `Créateur d'un contrat malveillant : ${ctag}` : "Créateur d'un contrat malveillant",
        "arnaque",
        sourceId,
        contract ? `contrat ${contract}` : null,
      ]);
  }
  return rows;
}

/** MyEtherWallet ethereum-lists : addresses-darklist.json — { address, comment, date }. */
export function parseMewDarklist(json: unknown, sourceId: string): CommunityRow[] {
  const list = z
    .array(z.object({ address: z.string(), comment: z.string().optional(), date: z.string().optional() }))
    .parse(json);
  const rows: CommunityRow[] = [];
  for (const x of list) {
    const address = normalizeFor("ethereum", x.address);
    if (!address) continue;
    const c = (x.comment ?? "").trim();
    rows.push([
      "ethereum",
      address,
      c ? `Signalée par MyEtherWallet : ${c}` : "Signalée par MyEtherWallet (fraude)",
      "arnaque",
      sourceId,
      x.date ? `signalement du ${x.date}` : null,
    ]);
  }
  return rows;
}

/** Ransomwhere : adresses Bitcoin ayant reçu des rançons — { address, blockchain, family, transactions[] }. */
export function parseRansomwhere(json: unknown, sourceId: string): CommunityRow[] {
  const list = z
    .array(
      z.object({
        address: z.string(),
        blockchain: z.string(),
        family: z.string().nullable().optional(),
        transactions: z.array(z.unknown()).optional(),
      }),
    )
    .parse(json);
  const rows: CommunityRow[] = [];
  for (const x of list) {
    if (x.blockchain !== "bitcoin") continue;
    const address = normalizeFor("bitcoin", x.address);
    if (!address) continue;
    const family = (x.family ?? "").trim();
    const known = family && !/^unlabeled$/i.test(family);
    const n = x.transactions?.length ?? 0;
    rows.push([
      "bitcoin",
      address,
      known
        ? `Rançongiciel ${family} — adresse de paiement de rançon`
        : "Rançongiciel (famille inconnue) — adresse de paiement de rançon",
      "arnaque",
      sourceId,
      n ? `${n} paiement${n > 1 ? "s" : ""} recensé${n > 1 ? "s" : ""}` : null,
    ]);
  }
  return rows;
}

const GENERIC_PLATFORM = "Plateforme d'échange (nom inconnu)";

/**
 * Une adresse 0x étiquetée « exchange » sans nom sur un réseau, mais nommée sur un autre (« Coinbase 10 »
 * sur Ethereum) : c'est la même clé, donc le même titulaire en général ; le nom est repris.
 */
export function nameGenericPlatforms(rows: CommunityRow[]): CommunityRow[] {
  const names = new Map<string, string>();
  for (const r of rows)
    if (
      r[3] === "plateforme" &&
      r[2] !== GENERIC_PLATFORM &&
      EVM_NETWORKS.includes(r[0]) &&
      !/— adresse de dépôt/.test(r[2])
    ) {
      const k = platformKey(r[1]);
      if (!names.has(k)) names.set(k, r[2]);
    }
  return rows.map((r) => {
    const name = r[2] === GENERIC_PLATFORM && EVM_NETWORKS.includes(r[0]) ? names.get(platformKey(r[1])) : undefined;
    return name ? [r[0], r[1], name, r[3], r[4], r[5]] : r;
  });
}

/** Doublons écartés : même réseau, même adresse, même libellé (la première source l'emporte). */
export function dedupe(rows: CommunityRow[], maxPerAddress = 6): CommunityRow[] {
  const seen = new Set<string>();
  const count = new Map<string, number>();
  const out: CommunityRow[] = [];
  for (const r of rows) {
    const a = `${r[0]}:${platformKey(r[1])}`;
    const k = `${a}:${r[2].toLowerCase()}`;
    if (seen.has(k)) continue;
    const n = count.get(a) ?? 0;
    if (n >= maxPerAddress) continue;
    seen.add(k);
    count.set(a, n + 1);
    out.push(r);
  }
  return out;
}
