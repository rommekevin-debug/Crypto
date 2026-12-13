import { describe, expect, it } from "vitest";
import { type Project, projectSchema } from "@/lib/local/model";
import { computePrejudice } from "@/lib/prejudice";
import type { PriceTable } from "@/lib/prices/pairs";

const T = (d: number) => `2026-11-0${d}T10:00:00.000Z`;
const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
const flow = (from: string, to: string, usdt: number, day: number, over: Record<string, unknown> = {}) => ({
  id: id(),
  kind: "transaction",
  chain: "tron",
  from,
  to,
  txid: `t${n}`,
  asset: "USDT",
  contract: USDT,
  raw: String(usdt * 1e6),
  decimals: 6,
  time: T(day),
  explorerUrl: null,
  certainty: "etabli",
  addedAt: T(1),
  ...over,
});
const addr = (address: string, labels: { label: string; category: string }[] = []) => ({
  chain: "tron",
  address,
  firstConsultedAt: T(1),
  lastConsultedAt: T(1),
  consultations: 1,
  labels: labels.map((l) => ({ id: id(), ...l, certainty: "etabli", basis: "PV", fromSource: null, at: T(1) })),
});
// 1 USDT = 0,90 € tous les jours.
const prices: PriceTable = Object.fromEntries(
  [1, 2, 3, 4, 5].map((d) => [`USDTEUR|2026-11-0${d}`, { eur: "0.9", basis: "jour" } as never]),
);

function project(flows: unknown[], addresses: unknown[]): Project {
  return projectSchema.parse({
    id: id(),
    kind: "dossier",
    procedureNumber: "P",
    title: "t",
    createdAt: T(1),
    updatedAt: T(1),
    addresses,
    journal: [],
    flows,
  });
}

describe("préjudice suivi", () => {
  it("répartit les fonds de la victime : plateforme, rupture, sans suite, retour", () => {
    const p = project(
      [
        flow("V", "S", 10000, 1), // victime → suspect : 9 000 €
        flow("X", "S", 10000, 1), // fonds d'origine inconnue sur le même portefeuille
        flow("S", "BIN", 8000, 2), // emporte 4 000 USDT de la victime (proportionnel : moitié)
        flow("S", "MIX", 4000, 3), // 2 000 USDT de la victime
        flow("S", "V", 2000, 4), // « gains » rendus : 1 000 USDT de la victime
      ],
      [
        addr("V", [{ label: "Victime", category: "victime" }]),
        addr("BIN", [{ label: "Binance", category: "plateforme" }]),
        addr("MIX", [{ label: "Tornado", category: "melangeur" }]),
      ],
    );
    const r = computePrejudice(p, prices);
    expect(r.victims.map((v) => v.address)).toEqual(["V"]);
    expect(r.total).toBe(BigInt(900000));
    expect(r.platforms).toMatchObject([{ name: "Binance", cents: BigInt(360000) }]);
    expect(r.ruptures).toMatchObject([{ name: "Tornado", cents: BigInt(180000) }]);
    expect(r.returned).toBe(BigInt(90000));
    expect(r.unknown).toMatchObject([{ address: "S", cents: BigInt(270000) }]);
    expect(r.platforms[0].cents + r.ruptures[0].cents + r.returned + r.unknownTotal).toBe(r.total);
  });

  it("ne compte ni les hypothèses ni les montants sans cours, et le signale", () => {
    const p = project(
      [
        flow("V", "S", 100, 1),
        flow("V", "S", 100, 1, { contract: "Tautrejeton", asset: "FAUX" }),
        flow("S", "BIN", 100, 2, { certainty: "hypothese" }),
      ],
      [
        addr("V", [{ label: "Victime", category: "victime" }]),
        addr("BIN", [{ label: "Binance", category: "plateforme" }]),
      ],
    );
    const r = computePrejudice(p, prices);
    expect(r.total).toBe(BigInt(9000));
    expect(r.unvaluedVictimFlows).toBe(1);
    expect(r.skippedFlows).toBe(1);
    expect(r.platforms).toEqual([]);
    expect(r.unknownTotal).toBe(BigInt(9000));
  });

  it("étiquette publique de plateforme reconnue sans étiquette du dossier", () => {
    const p = project([flow("V", "HOT", 50, 1)], [addr("V", [{ label: "Victime", category: "victime" }])]);
    const r = computePrejudice(p, prices, { "tron:HOT": [{ label: "OKX", category: "plateforme" }] });
    expect(r.platforms).toMatchObject([{ name: "OKX", cents: BigInt(4500) }]);
  });
});
