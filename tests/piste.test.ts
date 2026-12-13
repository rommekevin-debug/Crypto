import { describe, expect, it } from "vitest";
import { buildPiste, stepOf } from "@/lib/graph/piste";
import type { Flow, Project } from "@/lib/local/model";

const A = "0xEbbaBfc2019A312E3615196e9aC517C6bEe2a5F6";
const B = "0x8Ec6A153F3c386A62528B12E12e016921Bc4B176";
const C = "0x28C6c06298d514Db089934071355E5743bf21d60"; // Binance 14
const D = "0x0000000000000000000000000000000000000d0d";

let n = 0;
const flow = (from: string, to: string, time: string): Flow => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
  kind: "transaction",
  chain: "ethereum",
  from,
  to,
  txid: `0x${n}`,
  asset: "USDT",
  contract: null,
  raw: "5550",
  decimals: 6,
  time,
  explorerUrl: null,
  detail: "",
  certainty: "etabli",
  note: "",
  highlight: false,
  addedAt: time,
});
const consulted = (...addrs: string[]) =>
  addrs.map((address) => ({
    chain: "ethereum" as const,
    address,
    firstConsultedAt: "2026-12-01T00:00:00.000Z",
    lastConsultedAt: "2026-12-01T00:00:00.000Z",
    consultations: 1,
    note: "",
    certainty: "etabli" as const,
    labels: [],
    watch: null,
    highlight: null,
  }));
const labels = (_chain: string, a: string) => (a === C ? { label: "Binance", category: "plateforme" } : null);

describe("fil rouge (piste)", () => {
  const project: Pick<Project, "flows" | "addresses"> = {
    flows: [
      flow(A, B, "2026-12-01T21:10:00.000Z"),
      flow(B, C, "2026-12-01T21:18:00.000Z"),
      flow(B, D, "2026-12-02T08:04:00.000Z"),
    ],
    addresses: consulted(A, B),
  };

  it("depuis le graphe : départ, ici, plateforme, et l'embranchement à suivre", () => {
    const p = buildPiste(project, "ethereum", B, labels, [])!;
    expect(p.source).toBe("graphe");
    expect(p.steps.map((s) => [s.n, s.state, s.label])).toEqual([
      ["1", "depart", null],
      ["2", "ici", null],
      ["3", "plateforme", "Binance"],
    ]);
    expect(p.branches.map((s) => [s.n, s.state])).toEqual([["3b", "a-suivre"]]);
    expect(p.steps[2].via?.txid).toBeTruthy();
  });

  it("casse des adresses 0x ignorée", () => {
    const p = buildPiste(project, "ethereum", B.toLowerCase(), labels, [])!;
    expect(p.steps[1].state).toBe("ici");
  });

  it("repère d'une contrepartie : numéro d'étape", () => {
    const p = buildPiste(project, "ethereum", B, labels, []);
    expect(stepOf(p, "ethereum", A)?.n).toBe("1");
    expect(stepOf(p, "ethereum", D)?.n).toBe("3b");
    expect(stepOf(p, "ethereum", "0x1111111111111111111111111111111111111111")).toBeNull();
  });

  it("boucle dans le graphe : pas de boucle infinie", () => {
    const p = buildPiste(
      { flows: [flow(A, B, "2026-12-01T00:00:00.000Z"), flow(B, A, "2026-12-01T01:00:00.000Z")], addresses: [] },
      "ethereum",
      B,
      () => null,
      [],
    )!;
    expect(p.steps.length).toBeLessThanOrEqual(2);
  });

  it("fil rouge réinitialisé : les flux plus anciens ne comptent plus", () => {
    expect(buildPiste(project, "ethereum", B, labels, [], "2026-12-05T00:00:00.000Z")).toBeNull();
    const p = buildPiste(project, "ethereum", B, labels, [], "2026-12-01T21:15:00.000Z")!;
    expect(p.steps.map((s) => s.state)).toEqual(["ici", "plateforme"]);
  });

  it("hors graphe : parcours de l'onglet, coupé à l'adresse revisitée", () => {
    const trail = [
      { chain: "tron" as const, address: "TA" },
      { chain: "tron" as const, address: "TB" },
      { chain: "tron" as const, address: "TC" },
    ];
    const p = buildPiste(null, "tron", "TB", () => null, trail)!;
    expect(p.source).toBe("session");
    expect(p.steps.map((s) => s.state)).toEqual(["depart", "ici"]);
    expect(buildPiste(null, "tron", "TA", () => null, [{ chain: "tron", address: "TA" }])).toBeNull();
  });
});
