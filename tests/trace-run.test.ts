import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Transfer } from "@/lib/providers/types";
import type { LabelBrief } from "@/lib/service/lookup";

/*
 * Suivi automatique de bout en bout : les consultations (API) et le dossier (IndexedDB)
 * sont simulés ; on vérifie où et pourquoi le suivi s'arrête.
 */

const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const A = "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81";
const B = "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9";
const C = "TXFBqBbqJommqZf7BV8NNYzePh97UmJodJ";
const D = "TYASr5UV6HEcXatwdFQfmLVUqQQQMUxHLS";

/** Réponses simulées de /api/adresse/transactions, par adresse consultée. */
let pages: Record<string, { items: Transfer[]; labels?: Record<string, LabelBrief[]>; nextCursor?: string | null }>;
/** Étiquettes posées par l'enquêteur dans le dossier en cours. */
let projectLabels: { chain: "tron"; address: string; labels: { label: string; category: string }[] }[];
let added: unknown[];

vi.mock("@/lib/local/consult", () => ({
  consult: vi.fn(async (_endpoint: string, _body: unknown, opts: { address: string }) => {
    const p = pages[opts.address];
    if (!p) return { ok: false, error: "Source injoignable pour le moment." };
    return {
      ok: true,
      data: { items: p.items, counterpartyLabels: p.labels ?? {}, nextCursor: p.nextCursor ?? null },
    };
  }),
}));

vi.mock("@/lib/local/store", () => ({
  getActiveProject: vi.fn(async () => ({ addresses: projectLabels, flows: [] })),
  getScratch: vi.fn(async () => null),
  addFlows: vi.fn(async (flows: unknown[]) => {
    added.push(...flows);
    return flows.length;
  }),
}));

const out = (to: string, raw: string, time = "2026-01-02T10:00:00.000Z"): Transfer => ({
  chain: "tron",
  txid: `${to}-${raw}-${time}`,
  time,
  blockHeight: 1,
  status: "confirmed",
  direction: "out",
  asset: "USDT",
  contract: USDT,
  raw,
  decimals: 6,
  counterparties: [to],
  explorerUrl: "x",
});

const start = {
  chain: "tron" as const,
  address: A,
  time: "2026-01-01T09:00:00.000Z",
  raw: "1000",
  decimals: 6,
  asset: "USDT",
  contract: USDT,
};
const opts = { maxHops: 5, maxFlows: 20, maxBranches: 3 };
const platform = (label: string): LabelBrief[] => [
  { label, category: "plateforme", certainty: "etabli", source: "liste officielle", provenanceVerified: true },
];

async function trace(o = opts, signal?: AbortSignal) {
  const { runTrace } = await import("@/lib/trace/run");
  return runTrace(start, o, () => {}, signal);
}

beforeEach(() => {
  pages = {};
  projectLabels = [];
  added = [];
});

describe("suivi automatique : arrêts", () => {
  it("s'arrête à une plateforme et désigne l'adresse précédente pour la réquisition", async () => {
    pages[A] = { items: [out(B, "1000")] };
    pages[B] = { items: [out(C, "990", "2026-01-03T10:00:00.000Z")], labels: { [C]: platform("Binance 14") } };
    const r = await trace();
    expect(added).toHaveLength(2);
    expect(r.added).toBe(2);
    expect(r.stops).toEqual([
      expect.objectContaining({
        address: C,
        hop: 2,
        category: "plateforme",
        label: "Binance 14",
        requestAddress: B,
      }),
    ]);
    expect(r.errors).toEqual([]);
  });

  it("une adresse de dépôt étiquetée est elle-même l'adresse à requérir", async () => {
    pages[A] = { items: [out(B, "1000")], labels: { [B]: platform("Binance : adresse de dépôt") } };
    const r = await trace();
    expect(r.stops[0]).toMatchObject({ address: B, requestAddress: B, category: "plateforme" });
  });

  it("une étiquette posée dans le dossier arrête le suivi comme une étiquette publique", async () => {
    projectLabels = [{ chain: "tron", address: B, labels: [{ label: "Kraken", category: "plateforme" }] }];
    pages[A] = { items: [out(B, "1000")] };
    const r = await trace();
    expect(r.stops[0]).toMatchObject({ address: B, label: "Kraken", requestAddress: A });
    expect(r.stops[0].reason).toContain("étiquette du dossier");
  });

  it("fonds immobiles : aucune sortie après l'arrivée", async () => {
    pages[A] = { items: [out(B, "1000", "2025-12-31T10:00:00.000Z")] };
    const r = await trace();
    expect(added).toHaveLength(0);
    expect(r.stops[0]).toMatchObject({ address: A, hop: 1, category: null });
    expect(r.stops[0].reason).toContain("fonds probablement encore présents");
  });

  it("limite de sauts atteinte", async () => {
    pages[A] = { items: [out(B, "1000")] };
    pages[B] = { items: [out(C, "1000", "2026-01-03T10:00:00.000Z")] };
    const r = await trace({ ...opts, maxHops: 2 });
    expect(r.stops).toEqual([expect.objectContaining({ address: C, hop: 2 })]);
    expect(r.stops[0].reason).toContain("limite de sauts");
  });

  it("une source injoignable est signalée sans arrêter les autres branches", async () => {
    pages[A] = { items: [out(B, "500"), out(C, "500", "2026-01-02T11:00:00.000Z")] };
    pages[C] = { items: [out(D, "500", "2026-01-03T10:00:00.000Z")], labels: { [D]: platform("OKX") } };
    const r = await trace();
    expect(r.errors).toEqual([`${B} : Source injoignable pour le moment.`]);
    expect(r.stops).toEqual([expect.objectContaining({ address: D, label: "OKX" })]);
  });

  it("interruption à la demande", async () => {
    pages[A] = { items: [out(B, "1000")] };
    const ctrl = new AbortController();
    ctrl.abort();
    const r = await trace(opts, ctrl.signal);
    expect(r.errors).toEqual(["Suivi interrompu."]);
    expect(added).toHaveLength(0);
  });
});
