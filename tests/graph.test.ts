import { describe, expect, it } from "vitest";
import { layout, lookalikes, looseEnds, transferToFlows } from "@/lib/graph/flows";
import type { Flow } from "@/lib/local/model";
import { parseMempoolTxPage } from "@/lib/providers/bitcoin/mempool";
import { parseTgTrc20Page } from "@/lib/providers/tron/trongrid";
import txs from "./fixtures/mempool/txs.json";
import trc20 from "./fixtures/trongrid/trc20-usdt.json";

const BTC = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const TRX = "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81";

describe("transaction → flux du graphe", () => {
  it("Tron USDT entrant : un flux exact, Établi", () => {
    const t = parseTgTrc20Page(trc20, TRX, "https://tronscan.org/#", "TronGrid").items[0];
    expect(transferToFlows(t, TRX)).toEqual([
      expect.objectContaining({
        kind: "transaction",
        from: "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9",
        to: TRX,
        raw: "10000",
        asset: "USDT",
        decimals: 6,
        certainty: "etabli",
      }),
    ]);
  });

  it("Bitcoin entrant : un flux par adresse en entrée, montant net, précision si plusieurs", () => {
    const page = parseMempoolTxPage(txs, BTC, "https://mempool.space", "mempool.space");
    const t = page.items.find((x) => x.direction === "in" && x.btc!.inputs.length > 1)!;
    const flows = transferToFlows(t, BTC);
    const senders = new Set(t.btc!.inputs.map((i) => i.address).filter((a) => a && a !== BTC));
    expect(flows).toHaveLength(senders.size);
    expect(flows.every((f) => f.to === BTC && f.raw === t.raw)).toBe(true);
    expect(flows[0].detail).toMatch(/ont payé ensemble/);
  });

  it("Bitcoin sortant : un flux par sortie vers une autre adresse, montant de la sortie", () => {
    const page = parseMempoolTxPage(txs, BTC, "https://mempool.space", "mempool.space");
    const t = page.items.find((x) => x.direction === "out");
    if (!t) return; // la page enregistrée peut ne contenir que des entrées
    const flows = transferToFlows(t, BTC);
    const outs = t.btc!.outputs.filter((o) => o.address && o.address !== BTC);
    expect(flows.map((f) => f.raw)).toEqual(outs.map((o) => o.value));
  });

  it("transaction échouée : aucun flux", () => {
    const t = parseTgTrc20Page(trc20, TRX, "x", "TronGrid").items[0];
    expect(transferToFlows({ ...t, status: "failed" }, TRX)).toEqual([]);
  });
});

describe("disposition du graphe", () => {
  const f = (from: string, to: string, time: string): Flow => ({
    id: crypto.randomUUID(),
    kind: "transaction",
    highlight: false,
    chain: "tron",
    from,
    to,
    txid: "t",
    asset: "USDT",
    contract: null,
    raw: "1",
    decimals: 6,
    time,
    explorerUrl: null,
    detail: "",
    certainty: "etabli",
    note: "",
    addedAt: time,
  });
  it("colonnes dans le sens des fonds, cycles tolérés, positions manuelles conservées", () => {
    const flows = [
      f("A", "B", "2026-01-01T00:00:00Z"),
      f("B", "C", "2026-01-02T00:00:00Z"),
      f("A", "C", "2026-01-03T00:00:00Z"),
      f("C", "A", "2026-01-04T00:00:00Z"),
    ];
    const n = layout(flows, { "tron:B": { x: 5, y: 6 } });
    const pos = Object.fromEntries(n.map((x) => [x.address, [x.x, x.y]]));
    expect(pos.A[0]).toBe(0);
    expect(pos.B).toEqual([5, 6]);
    expect(pos.C[0]).toBe(560); // A → B → C : troisième colonne
  });
});

describe("adresses sosies (empoisonnement d'adresse)", () => {
  it("repère une adresse qui imite le début et la fin d'une autre", () => {
    const real = "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9";
    const fake2 = `TJCV${"q".repeat(26)}cdk9`;
    const m = lookalikes([real, "TS3RMVfZxxxxxxxxxxxxxxxxxxxxCHAby1k", fake2], [TRX]);
    expect(m.get(fake2)).toBe(real);
    expect(m.get(real)).toBe(fake2); // sans référence, on ne sait pas laquelle est la vraie : les deux sont signalées
    expect(m.has("TS3RMVfZxxxxxxxxxxxxxxxxxxxxCHAby1k")).toBe(false);
  });
  it("l'adresse consultée n'est jamais signalée comme piège", () => {
    const fake = `TNiq${"x".repeat(26)}ZH81`;
    const m = lookalikes([fake], [TRX]);
    expect(m.get(fake)).toBe(TRX);
    expect(m.has(TRX)).toBe(false);
  });
});

describe("bouts de piste (suivi automatique)", () => {
  const g = (from: string, to: string, time: string): Flow => ({
    id: crypto.randomUUID(),
    kind: "transaction",
    highlight: false,
    chain: "tron",
    from,
    to,
    txid: "x",
    asset: "USDT",
    contract: null,
    raw: "1000000",
    decimals: 6,
    time,
    explorerUrl: null,
    detail: "",
    certainty: "etabli",
    note: "",
    addedAt: time,
  });
  it("ne garde que les adresses sans sortie, la plus récente d'abord", () => {
    const ends = looseEnds([
      g("A", "B", "2026-01-01T00:00:00Z"),
      g("B", "C", "2026-01-02T00:00:00Z"),
      g("B", "D", "2026-01-03T00:00:00Z"),
      g("A", "C", "2026-01-04T00:00:00Z"),
    ]);
    expect(ends.map((f) => f.to)).toEqual(["C", "D"]);
  });
});
