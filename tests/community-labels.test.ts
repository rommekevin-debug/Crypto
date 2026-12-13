import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  classify,
  dedupe,
  nameGenericPlatforms,
  parseCsv,
  parseDawsbotAccounts,
  parseEtherscanCombined,
  parseFortaContracts,
  parseFortaPhishing,
  parseMewDarklist,
  parseRansomwhere,
  type ShardRecord,
} from "@/lib/labels/community";
import { LABEL_CATEGORIES } from "@/lib/labels/format";
import { platformName } from "@/lib/ui/format";
import { digest, platformKey, shardName, split } from "@/lib/platforms/format";

vi.mock("server-only", () => ({}));

const COINBASE = "0xA9D1e08C7793af67e9d92fe308d5697FB81d3E43";
const BITGET_DEP = "0x000483C56FE99127fbd62da5D8b899a159116dc1";

describe("classement des étiquettes d'explorateurs", () => {
  it("plateformes : nom de l'explorateur gardé, adresse de dépôt reconnue", () => {
    expect(classify(["exchange"], "Coinbase 10")).toEqual({ category: "plateforme", label: "Coinbase 10" });
    expect(classify(["bitget"], `Bitget Dep: ${BITGET_DEP}`)).toEqual({
      category: "plateforme",
      label: "Bitget — adresse de dépôt d'un client",
    });
    // Étiquette erronée dans la source (« bilaxy ») : le nom fait foi.
    expect(classify(["bilaxy"], "Binance Dep: 0x002983b0776e37da1c2f316e6253e9c1b740b6f8").label).toBe(
      "Binance — adresse de dépôt d'un client",
    );
    expect(classify(["deribit"], "")).toEqual({ category: "plateforme", label: "Deribit" });
    expect(classify(["exchange"], "null")).toEqual({
      category: "plateforme",
      label: "Plateforme d'échange (nom inconnu)",
    });
    expect(classify([], "Kraken 4")).toEqual({ category: "plateforme", label: "Kraken 4" });
  });
  it("la catégorie la plus utile l'emporte (mélangeur, fraude, puis plateforme, pont, échange)", () => {
    expect(classify(["bridge", "kucoin"], "xDai: Bridge").category).toBe("plateforme");
    expect(classify(["tornado-cash"], "Tornado.Cash: Proxy").category).toBe("melangeur");
    expect(classify(["heist", "exchange"], "Bybit Exploiter 1").category).toBe("arnaque");
    expect(classify(["balancer"], "Balancer: Vault").category).toBe("echange");
    expect(classify(["bridge"], "Binance: Bridge").category).toBe("pont");
    expect(classify(["wazirx-exploit"], "").category).toBe("arnaque");
  });
  it("les sanctions des explorateurs ne font pas foi : jamais « sanction », mention à vérifier", () => {
    const r = classify(["blocked", "ofac-sanctioned"], "OFAC Blocked: 0x35f...4b1");
    expect(r.category).toBe("autre");
    expect(r.label).toMatch(/à vérifier sur la liste officielle/);
    expect(classify(["blocked", "mixer", "ofac-sanctions-lists", "tornado-cash"], "Tornado.Cash: Trees").category).toBe(
      "melangeur",
    );
  });
  it("sans nom : libellé lisible en français, sinon l'étiquette telle quelle", () => {
    expect(classify(["genesis-address"], "").label).toBe("Adresse du bloc de genèse d'Ethereum (2015)");
    expect(classify(["take-action"], "").label).toBe("Étiquette d'explorateur « take-action »");
    expect(classify(["phish-hack"], "").label).toBe("Fraude ou piratage signalé (« phish-hack »)");
  });
});

describe("nom de plateforme pour la réquisition", () => {
  it("numéros, portefeuilles chauds et mention d'un autre réseau retirés", () => {
    expect(platformName("Coinbase 10 (relevée sur Ethereum, World Chain)")).toBe("Coinbase");
    expect(platformName("Binance Hot Wallet 10")).toBe("Binance");
    expect(platformName("Kraken: Hot Wallet")).toBe("Kraken");
    expect(platformName("Bitget — adresse de dépôt d'un client")).toBe("Bitget");
    expect(platformName("Coinbase Prime 70")).toBe("Coinbase Prime");
  });
});

describe("lecture des sources", () => {
  it("CSV avec guillemets et virgules", () => {
    expect(parseCsv('a,b\n"x, y","z ""q"""\r\n1,2\n')).toEqual([
      { a: "x, y", b: 'z "q"' },
      { a: "1", b: "2" },
    ]);
  });
  it("dawsbot v1 : réseaux par identifiant, étiquettes regroupées par adresse, réseaux inconnus écartés", () => {
    const csv = [
      "address,chainId,label,nameTag",
      `${COINBASE.toLowerCase()},1,exchange,Coinbase 10`,
      `${COINBASE.toLowerCase()},1,coinbase,Coinbase 10`,
      `${COINBASE.toLowerCase()},8453,exchange,Coinbase 10`,
      `${BITGET_DEP},1,bitget,Bitget Dep: ${BITGET_DEP}`,
      "0x000000000000000000000000000000000000dead,999999,burn,Null",
      "pas une adresse,1,exchange,x",
    ].join("\n");
    const rows = parseDawsbotAccounts(csv, "dawsbot-v1");
    expect(rows.map((r) => [r[0], r[2], r[3]])).toEqual([
      ["ethereum", "Coinbase 10", "plateforme"],
      ["base", "Coinbase 10", "plateforme"],
      ["ethereum", "Bitget — adresse de dépôt d'un client", "plateforme"],
    ]);
    expect(rows[0][5]).toBe("étiquettes d'explorateur « exchange, coinbase »");
  });
  it("etherscan-labels : tous les noms gardés, sur le réseau de l'explorateur", () => {
    const rows = parseEtherscanCombined(
      {
        "": { name: "Sum of 4 Accounts", labels: ["bridge"] },
        "0x8894e0a0c962cb723c1976a4421c95949be2d4e3": {
          name: "Binance: Hot Wallet 6",
          labels: ["binance", "exchange"],
        },
        "0x049dde1697a4de2ba32d4d1bbbd63870868333ec": {
          name: "CryptoCruisers: Deployer",
          labels: ["contract-deployer"],
        },
      },
      "bsc",
      "etherscan-labels-bscscan",
    );
    expect(rows.map((r) => [r[0], r[2], r[3]])).toEqual([
      ["bsc", "Binance: Hot Wallet 6", "plateforme"],
      ["bsc", "CryptoCruisers: Deployer", "autre"],
    ]);
  });
  it("Forta, MyEtherWallet : fraude ; créateur d'un contrat malveillant relié au contrat", () => {
    expect(
      parseFortaPhishing(
        "address,etherscan_tag,etherscan_labels,is_contract\n0x00000000072d54638c2c2a3da3f715360269eea1,Fake_Phishing4939,phish-hack,False\n",
        "f",
      )[0],
    ).toEqual([
      "ethereum",
      "0x00000000072D54638c2c2A3DA3f715360269EEA1",
      "Hameçonnage ou piratage signalé (« Fake_Phishing4939 »)",
      "arnaque",
      "f",
      "phish-hack",
    ]);
    const c = parseFortaContracts(
      "contract_address,contract_tag,contract_creator,contract_creation_tx,contract_creator_tag,source,notes,contract_creator_etherscan_label\n0x04ae3226c80e8c04d35e6e56089345bdd06da6de,Multichain Exploiter 10,0x98f5b0a99f258a09403d965647ee9d53677914af,0xe9,,Luabase,,exploit\n",
      "ethereum",
      "fc",
    );
    expect(c.map((r) => r[2])).toEqual([
      "Contrat malveillant : Multichain Exploiter 10",
      "Créateur d'un contrat malveillant",
    ]);
    expect(c[1][5]).toBe("contrat 0x04aE3226C80E8C04D35E6e56089345BdD06DA6DE");
    const m = parseMewDarklist(
      [{ address: "0x09750ad360fdb7a2ee23669c4503c974d86d8694", comment: "XRP phishing website", date: "2020-11-17" }],
      "mew",
    );
    expect(m[0].slice(2)).toEqual([
      "Signalée par MyEtherWallet : XRP phishing website",
      "arnaque",
      "mew",
      "signalement du 2020-11-17",
    ]);
  });
  it("Ransomwhere : adresses Bitcoin, famille du rançongiciel", () => {
    const r = parseRansomwhere(
      [
        {
          address: "17TMc2UkVRSga2yYvuxSD9Q1XyB2EPRjTF",
          blockchain: "bitcoin",
          family: "Netwalker (Mailto)",
          transactions: [{}, {}],
        },
        {
          address: "34PgigDGrCaRzMcV1uTd1DpqVABDS6u8x1",
          blockchain: "bitcoin",
          family: "Unlabeled",
          transactions: [{}],
        },
        { address: "0x09750ad360fdb7a2ee23669c4503c974d86d8694", blockchain: "bitcoin", family: "X" },
      ],
      "ransomwhere",
    );
    expect(r.map((x) => [x[0], x[2], x[5]])).toEqual([
      ["bitcoin", "Rançongiciel Netwalker (Mailto) — adresse de paiement de rançon", "2 paiements recensés"],
      ["bitcoin", "Rançongiciel (famille inconnue) — adresse de paiement de rançon", "1 paiement recensé"],
    ]);
  });
  it("plateforme sans nom sur un réseau, nommée sur un autre : le nom est repris (adresses 0x seulement)", () => {
    const rows = nameGenericPlatforms([
      ["ethereum", COINBASE, "Coinbase 10", "plateforme", "a", null],
      ["avalanche", COINBASE, "Plateforme d'échange (nom inconnu)", "plateforme", "a", null],
      ["ethereum", BITGET_DEP, "Plateforme d'échange (nom inconnu)", "plateforme", "a", null],
    ]);
    expect(rows.map((r) => r[2])).toEqual(["Coinbase 10", "Coinbase 10", "Plateforme d'échange (nom inconnu)"]);
  });
  it("doublons : même réseau, même adresse, même libellé (casse de l'adresse ignorée)", () => {
    const rows = dedupe([
      ["ethereum", COINBASE, "Coinbase 10", "plateforme", "a", null],
      ["ethereum", COINBASE.toLowerCase(), "coinbase 10", "plateforme", "b", null],
      ["base", COINBASE, "Coinbase 10", "plateforme", "a", null],
    ]);
    expect(rows.map((r) => [r[0], r[4]])).toEqual([
      ["ethereum", "a"],
      ["base", "a"],
    ]);
  });
});

describe("index communautaire : recherche sur le serveur", () => {
  const manifest = {
    version: 1,
    generatedAt: "2026-12-10T05:41:00.000Z",
    shardBits: 12,
    categories: [...LABEL_CATEGORIES],
    sources: [
      {
        id: "dawsbot-v1",
        name: "dawsbot/eth-labels — étiquettes d'explorateurs, 9 réseaux",
        url: "https://raw.githubusercontent.com/dawsbot/eth-labels/v1/data/csv/accounts.csv",
        licence: "MIT",
        fetchedAt: "2026-12-10T05:41:00.000Z",
        publishedAt: "2026-09-25",
        sha256: "0".repeat(64),
        certainty: "probable",
        provenanceVerified: false,
        note: "Liste communautaire.",
        count: 3,
      },
    ],
    total: 3,
  };
  const plat = LABEL_CATEGORIES.indexOf("plateforme");
  const files = new Map<string, string>();
  const requested: string[] = [];

  beforeEach(async () => {
    vi.resetModules();
    requested.length = 0;
    files.clear();
    const recs: [string, ShardRecord][] = [];
    for (const [net, address, label] of [
      ["ethereum", COINBASE, "Coinbase 10"],
      ["worldchain", COINBASE, "Coinbase 10"],
      ["bitcoin", "17TMc2UkVRSga2yYvuxSD9Q1XyB2EPRjTF", "Rançongiciel Netwalker — adresse de paiement de rançon"],
    ] as const) {
      const { shard, key } = split(await digest(platformKey(address)));
      recs.push([`e/${shardName(shard)}.json`, [Buffer.from(key).toString("hex"), net, label, plat, 0, null]]);
    }
    for (const [path, r] of recs) files.set(path, JSON.stringify([...JSON.parse(files.get(path) ?? "[]"), r]));
    process.env.APP_SECRET = "s".repeat(40);
    process.env.PLATFORMS_DATA_URL = "https://donnees.example/plateformes";
    vi.stubGlobal("fetch", async (url: string) => {
      const path = url.replace("https://donnees.example/plateformes/", "");
      requested.push(path);
      if (path === "etiquettes.json") return new Response(JSON.stringify(manifest));
      return new Response(files.get(path) ?? "[]");
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("adresse 0x : étiquette du réseau consulté, sans doublon pour les autres réseaux", async () => {
    const { findCommunityLabels } = await import("@/lib/labels/community-lookup");
    const r = await findCommunityLabels("ethereum", [COINBASE.toLowerCase()]);
    expect(r.unavailable).toBe(false);
    expect(r.labels[COINBASE.toLowerCase()]).toHaveLength(1);
    expect(r.labels[COINBASE.toLowerCase()][0]).toMatchObject({
      label: "Coinbase 10",
      category: "plateforme",
      certainty: "probable",
      provenanceVerified: false,
      licence: "MIT",
    });
    expect(requested.every((p) => p === "etiquettes.json" || /^e\/[0-9a-f]{3}\.json$/.test(p))).toBe(true);
    expect(requested.join(" ").toLowerCase()).not.toContain(COINBASE.toLowerCase());
  });
  it("réseau compatible sans étiquette propre : réseaux d'origine indiqués", async () => {
    const { findCommunityLabels } = await import("@/lib/labels/community-lookup");
    const r = await findCommunityLabels("bsc", [COINBASE]);
    expect(r.labels[COINBASE][0].label).toBe("Coinbase 10 (relevée sur Ethereum, World Chain)");
    expect(r.labels[COINBASE][0].note).toMatch(/autre réseau compatible/);
  });
  it("Bitcoin : seulement les étiquettes Bitcoin", async () => {
    const { findCommunityLabels } = await import("@/lib/labels/community-lookup");
    expect(
      (await findCommunityLabels("bitcoin", ["17TMc2UkVRSga2yYvuxSD9Q1XyB2EPRjTF"])).labels[
        "17TMc2UkVRSga2yYvuxSD9Q1XyB2EPRjTF"
      ],
    ).toHaveLength(1);
    expect((await findCommunityLabels("litecoin", ["17TMc2UkVRSga2yYvuxSD9Q1XyB2EPRjTF"])).labels).toEqual({});
  });
  it("index injoignable : signalé, aucune conclusion", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const { findCommunityLabels } = await import("@/lib/labels/community-lookup");
    expect(await findCommunityLabels("ethereum", [COINBASE])).toEqual({ labels: {}, unavailable: true });
  });
});
