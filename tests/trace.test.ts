import { describe, expect, it } from "vitest";
import type { Transfer } from "@/lib/providers/types";
import { assetIdFor, pickOutgoing, stepFlows } from "@/lib/trace/plan";

const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const A = "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81";
const t = (over: Partial<Transfer>): Transfer => ({
  chain: "tron",
  txid: Math.random().toString(16).slice(2),
  time: "2026-01-01T10:00:00.000Z",
  blockHeight: 1,
  status: "confirmed",
  direction: "out",
  asset: "USDT",
  contract: USDT,
  raw: "100",
  decimals: 6,
  counterparties: ["TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9"],
  explorerUrl: "x",
  ...over,
});
const arrival = {
  chain: "tron" as const,
  address: A,
  time: "2026-01-01T09:00:00.000Z",
  raw: "1000",
  decimals: 6,
  asset: "USDT",
  contract: USDT,
};

describe("suivi automatique", () => {
  it("actif attendu par l'API", () => {
    expect(assetIdFor("tron", "USDT", USDT)).toBe("USDT");
    expect(assetIdFor("tron", "TRX", null)).toBe("native");
    expect(assetIdFor("ethereum", "PEPE", "0xabc")).toBe("ERC20");
    expect(assetIdFor("bitcoin", "BTC", null)).toBe("native");
  });

  it("sorties postérieures, même actif, dans l'ordre, jusqu'à couvrir le montant", () => {
    const outs = pickOutgoing(
      [
        t({ time: "2026-01-01T08:00:00.000Z", raw: "999" }), // avant l'arrivée
        t({ time: "2026-01-01T12:00:00.000Z", raw: "500" }),
        t({ time: "2026-01-01T11:00:00.000Z", raw: "490" }),
        t({ time: "2026-01-01T11:30:00.000Z", raw: "50", contract: "autre" }),
        t({ time: "2026-01-01T11:10:00.000Z", raw: "10", direction: "in" }),
        t({ time: "2026-01-01T13:00:00.000Z", raw: "700" }),
      ],
      arrival,
    );
    expect(outs.map((o) => o.raw)).toEqual(["490", "500"]);
  });

  it("flux en hypothèse et arrivées suivantes", () => {
    const { flows, next } = stepFlows([t({ raw: "990" })], A);
    expect(flows).toHaveLength(1);
    expect(flows[0]).toMatchObject({ certainty: "hypothese", from: A, to: "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9" });
    expect(next[0]).toMatchObject({ address: "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9", raw: "990", contract: USDT });
  });

  it("aucune sortie : rien à suivre", () => {
    expect(pickOutgoing([t({ direction: "in" })], arrival)).toEqual([]);
  });
});
