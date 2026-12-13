import { describe, expect, it } from "vitest";
import type { Transfer, TransferPage } from "@/lib/providers/types";
import { collectFiltered, matches } from "@/lib/service/filter";
import { transfersInput } from "@/lib/service/schemas";

const t = (time: string | null, raw: string, decimals = 8): Transfer => ({
  chain: "bitcoin",
  txid: `${time}-${raw}`,
  time,
  blockHeight: 1,
  status: time ? "confirmed" : "pending",
  direction: "in",
  asset: "BTC",
  contract: null,
  raw,
  decimals,
  counterparties: [],
  explorerUrl: "",
});

describe("filtres date et montant", () => {
  const none = { from: null, to: null, minAmount: null };

  it("bornes de dates incluses, en UTC", () => {
    const f = { ...none, from: "2026-11-01", to: "2026-11-30" };
    expect(matches(t("2026-11-01T00:00:00.000Z", "1"), f)).toBe(true);
    expect(matches(t("2026-11-30T23:59:59.999Z", "1"), f)).toBe(true);
    expect(matches(t("2026-12-01T00:00:00.000Z", "1"), f)).toBe(false);
    expect(matches(t("2026-10-31T23:59:59.999Z", "1"), f)).toBe(false);
  });

  it("transaction non confirmée (la plus récente) : gardée sauf si une date de fin est fixée", () => {
    expect(matches(t(null, "1"), { ...none, from: "2026-01-01" })).toBe(true);
    expect(matches(t(null, "1"), none)).toBe(true);
    expect(matches(t(null, "1"), { ...none, to: "2026-12-31" })).toBe(false);
  });

  it("montant minimal", () => {
    expect(matches(t("2026-11-01T00:00:00Z", "100000000"), { ...none, minAmount: "1" })).toBe(true);
    expect(matches(t("2026-11-01T00:00:00Z", "99999999"), { ...none, minAmount: "1" })).toBe(false);
  });

  it("parcourt plusieurs pages et s'arrête dès qu'on dépasse la date de début", async () => {
    const pages: Record<string, TransferPage> = {
      start: { items: [t("2026-11-20T00:00:00Z", "1"), t("2026-11-10T00:00:00Z", "1")], nextCursor: "p2" },
      p2: { items: [t("2026-11-05T00:00:00Z", "1"), t("2026-10-01T00:00:00Z", "1")], nextCursor: "p3" },
      p3: { items: [t("2026-09-01T00:00:00Z", "1")], nextCursor: null },
    };
    const seen: (string | null)[] = [];
    const r = await collectFiltered(
      async (c) => {
        seen.push(c);
        return pages[c ?? "start"];
      },
      null,
      { from: "2026-11-01", to: "2026-11-15", minAmount: null },
      { wanted: 25, maxPages: 10 },
    );
    expect(seen).toEqual([null, "p2"]);
    expect(r.items.map((i) => i.time)).toEqual(["2026-11-10T00:00:00Z", "2026-11-05T00:00:00Z"]);
    expect(r.nextCursor).toBeNull();
    expect(r.truncated).toBe(false);
  });

  it("limite de pages : signale que le parcours est incomplet", async () => {
    const r = await collectFiltered(
      async () => ({ items: [t("2026-11-20T00:00:00Z", "1")], nextCursor: "x" }),
      null,
      { from: null, to: null, minAmount: "5" },
      { wanted: 25, maxPages: 3 },
    );
    expect(r).toMatchObject({ items: [], nextCursor: "x", scannedPages: 3, truncated: true });
  });

  it("sans filtre : une seule page", async () => {
    let n = 0;
    const r = await collectFiltered(
      async () => (n++, { items: [t("2026-11-20T00:00:00Z", "1")], nextCursor: "x" }),
      null,
      { from: null, to: null, minAmount: null },
      { wanted: 25, maxPages: 3 },
    );
    expect(n).toBe(1);
    expect(r.nextCursor).toBe("x");
  });
});

describe("validation des entrées (zod)", () => {
  it("valeurs par défaut et normalisation", () => {
    expect(transfersInput.parse({ address: " x " })).toEqual({
      address: "x",
      archiveRaw: true,
      asset: "native",
      cursor: null,
      from: null,
      to: null,
      minAmount: null,
    });
    expect(transfersInput.parse({ address: "x", minAmount: "" }).minAmount).toBeNull();
    expect(transfersInput.parse({ address: "x", minAmount: "0,5" }).minAmount).toBe("0,5");
  });
  it("refus", () => {
    expect(() => transfersInput.parse({ address: "" })).toThrow();
    expect(() => transfersInput.parse({ address: "x", from: "03/12/2026" })).toThrow();
    expect(() => transfersInput.parse({ address: "x", minAmount: "1e9" })).toThrow();
    expect(() => transfersInput.parse({ address: "x", asset: "../x" })).toThrow();
  });
});

describe("progression page par page", () => {
  it("signale chaque page lue avec les transactions retenues", async () => {
    const pages: Record<string, TransferPage> = {
      start: { items: [t("2026-11-20T00:00:00Z", "5"), t("2026-11-19T00:00:00Z", "1")], nextCursor: "p2" },
      p2: { items: [t("2026-11-18T00:00:00Z", "7")], nextCursor: null },
    };
    const seen: { page: number; n: number; scanned: number }[] = [];
    const r = await collectFiltered(
      (c) => Promise.resolve(pages[c ?? "start"]),
      null,
      { from: null, to: null, minAmount: "0.00000004" },
      {
        wanted: 25,
        maxPages: 4,
        onPage: (p) => seen.push({ page: p.page, n: p.matched.length, scanned: p.scannedItems }),
      },
    );
    expect(r.items).toHaveLength(2);
    expect(seen).toEqual([
      { page: 1, n: 1, scanned: 2 },
      { page: 2, n: 1, scanned: 3 },
    ]);
  });
});
