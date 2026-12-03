import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toEip55 } from "@/lib/chains/detect";
import { labelsFileSchema, parseDawsbot, parseEtherscanLabels, parseOfacSdn } from "@/lib/labels/format";
import bundled from "@/data/labels.json";

const xml = readFileSync(new URL("./fixtures/ofac/sdn-extrait.xml", import.meta.url), "utf8");

describe("OFAC SDN (extrait réel de la liste du 2026-12-02)", () => {
  const r = parseOfacSdn(xml);
  const find = (a: string) => r.rows.filter((x) => x[1] === a);

  it("date de publication", () => {
    expect(r.publishedAt).toBe("2026-12-02");
  });
  it("Bitcoin : adresse, nom, programme, référence", () => {
    const [row] = find("1MLPqwaFFUBZePTjpR3nxRoK19Cv9mPCc7");
    expect(row[0]).toBe("bitcoin");
    expect(row[2]).toMatch(/WANG.*programme/);
    expect(row[3]).toBe("sanction");
    expect(row[4]).toBe("ofac-sdn");
    expect(row[5]).toMatch(/^SDN uid \d+$/);
  });
  it("USDT : blockchain déduite du format (Tron ou Ethereum)", () => {
    expect(find("TA3941uFAvmVibSkQ6fMJXxmaSNovX86mz")[0][0]).toBe("tron");
    const eth = find(toEip55("fac583c0cf07ea434052c49115a4682172ab6b4f"));
    expect(eth[0][0]).toBe("ethereum"); // normalisée en somme de contrôle EIP-55
    expect(eth[0][2]).toMatch(/déclarée en USDT/);
  });
  it("adresse Tron déclarée « XBT » par erreur : conservée avec une mention", () => {
    const [row] = find("TUCsTq7TofTCJRRoHk6RvhMoS2mJLm5Yzq");
    expect(row[0]).toBe("tron");
    expect(row[2]).toMatch(/erreur probable de la liste/);
  });
  it("Ethereum : adresses en minuscules normalisées", () => {
    expect(find(toEip55("252a8bd2319d8a555b872990601221b3a2053bce"))).toHaveLength(1);
  });
  it("Litecoin retenu (avec le bon réseau), entrées sans adresse ignorées", () => {
    expect(r.rows.filter((x) => x[1].startsWith("L")).every((x) => x[0] === "litecoin")).toBe(true);
    expect(r.rows.some((x) => x[0] === "litecoin")).toBe(true);
    expect(r.rows.some((x) => /AEROCARIBBEAN/.test(x[2]))).toBe(false);
    expect(r.rejected).toEqual([]);
  });
});

describe("listes libres (MIT)", () => {
  it("dawsbot : libellé par défaut si vide, adresses invalides écartées", () => {
    const rows = parseDawsbot(
      [
        { address: "0x05f51aab068caa6ab7eeb672f88c180f67f17ec7", nameTag: "ABCC" },
        { address: "0x1ccbdff6336b1027995a27a77b41fa87eb6608a3", nameTag: "" },
        { address: "pas une adresse", nameTag: "x" },
      ],
      "plateforme",
      "Plateforme d'échange (nom inconnu)",
      "dawsbot-exchange",
    );
    expect(rows).toHaveLength(2);
    expect(rows[0][2]).toBe("ABCC");
    expect(rows[1][2]).toBe("Plateforme d'échange (nom inconnu)");
  });
  it("etherscan-labels : seules les catégories retenues, la plus utile l'emporte", () => {
    const rows = parseEtherscanLabels(
      {
        "0x689c56aef474df92d44a1b70850f808488f9769c": { name: "KuCoin 2", labels: ["kucoin"] },
        "0x22ff777ef6fe0690f1f74c6758126909653ad56a": { name: "Balancer", labels: ["balancer"] },
        "0x3d4cc8a61c7528fd86c55cfe061a78dcba48edd1": { name: "Burn", labels: ["burn"] },
        "0x4aa42145aa6ebf72e164c9bbc74fbd3788045016": { name: "xDai: Bridge", labels: ["bridge", "kucoin"] },
        "0x722122df12d4e14e13ac3b6895a86e84145b6967": { name: "Tornado.Cash: Proxy", labels: ["tornado-cash"] },
      },
      "etherscan-labels",
    );
    expect(rows.map((r) => [r[2], r[3]])).toEqual([
      ["KuCoin 2", "plateforme"],
      ["Balancer", "echange"],
      ["xDai: Bridge", "plateforme"],
      ["Tornado.Cash: Proxy", "melangeur"],
    ]);
  });
});

describe("fichier d'étiquettes embarqué", () => {
  const file = labelsFileSchema.parse(bundled);
  it("format valide, chaque entrée renvoie à une source déclarée", () => {
    const ids = new Set(file.sources.map((s) => s.id));
    expect(file.entries.every((e) => ids.has(e[4]))).toBe(true);
  });
  it("seule la source officielle est « Établi » ; les listes communautaires restent « Probable »", () => {
    for (const s of file.sources) {
      if (s.id === "ofac-sdn") expect(s).toMatchObject({ certainty: "etabli", provenanceVerified: true });
      else expect(s).toMatchObject({ certainty: "probable", provenanceVerified: false });
    }
  });
});
