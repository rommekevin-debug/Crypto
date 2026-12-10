import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toEip55 } from "@/lib/chains/detect";
import { labelsFileSchema, parseOfacSdn } from "@/lib/labels/format";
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

describe("fichier d'étiquettes embarqué", () => {
  const file = labelsFileSchema.parse(bundled);
  it("format valide, chaque entrée renvoie à une source déclarée", () => {
    const ids = new Set(file.sources.map((s) => s.id));
    expect(file.entries.every((e) => ids.has(e[4]))).toBe(true);
  });
  it("seule la liste officielle OFAC reste embarquée (les grandes listes sont publiées en tranches)", () => {
    expect(file.sources.map((s) => s.id)).toEqual(["ofac-sdn"]);
    expect(file.sources[0]).toMatchObject({ certainty: "etabli", provenanceVerified: true });
  });
});
