import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { findPrice, parseOhlc } from "@/lib/prices/kraken";
import { eurPlain, eurText, formatEurCents, pricePair, priceRequests, valueCents } from "@/lib/prices/pairs";

const day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 1000;

describe("valeur en euros", () => {
  it("calcul exact puis arrondi au centime", () => {
    expect(valueCents("150000000", 8, "60000.5")).toBe(BigInt(9000075)); // 1,5 BTC × 60 000,5 €
    expect(valueCents("1", 18, "3000")).toBe(BigInt(0));
    expect(valueCents("2500000", 6, "0.9234")).toBe(BigInt(231)); // 2,5 USDT → 2,3085 € → 2,31 €
  });
  it("format français", () => {
    expect(formatEurCents(BigInt(123456789))).toBe("1 234 567,89 €");
    expect(formatEurCents(BigInt(5))).toBe("0,05 €");
    expect(formatEurCents(BigInt(0))).toBe("< 0,01 €");
  });
  it("seuls les actifs natifs et les stables officiels sont valorisés", () => {
    expect(pricePair("bitcoin", null)).toBe("XBTEUR");
    expect(pricePair("polygon", null)).toBe("POLEUR");
    expect(pricePair("tron", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t")).toBe("USDTEUR");
    expect(pricePair("ethereum", "0xdAC17F958D2ee523a2206206994597C13D831ec7")).toBe("USDTEUR");
    // Contrat USDT d'Ethereum présenté sur un autre réseau : refusé.
    expect(pricePair("base", "0xdAC17F958D2ee523a2206206994597C13D831ec7")).toBeNull();
    // Faux « USDT » : refusé.
    expect(pricePair("ethereum", "0x1111111111111111111111111111111111111111")).toBeNull();
  });
  it("exports : texte, valeur tableur et demandes de cours", () => {
    const prices = { "XBTEUR|2024-03-01": { eur: "57000", basis: "jour" as const, from: "2024-03-01" } };
    const it = {
      chain: "bitcoin" as const,
      contract: null,
      raw: "100000000",
      decimals: 8,
      time: "2024-03-01T10:00:00.000Z",
    };
    expect(eurText(prices, it)).toBe("57 000,00 €");
    expect(eurPlain(prices, it)).toBe("57000,00");
    expect(eurText(prices, { ...it, time: "2024-03-02T00:00:00.000Z" })).toBeNull();
    expect(priceRequests([it, it, { ...it, contract: "0xfake" }])).toEqual([{ pair: "XBTEUR", date: "2024-03-01" }]);
  });
});

describe("cours Kraken", () => {
  const ohlc = {
    error: [],
    result: {
      XXBTZEUR: [
        [day("2026-01-01"), "1", "1", "1", "90000.0", "89500.5", "10", 5],
        [day("2026-01-02"), "1", "1", "1", "91000.0", "0.0", "0", 0],
      ],
      last: 1,
    },
  };
  it("lit les bougies (VWAP, sinon clôture)", () => {
    const c = parseOhlc(ohlc);
    expect(findPrice("2026-01-01", c, [])).toEqual({ eur: "89500.5", basis: "jour", from: "2026-01-01" });
    expect(findPrice("2026-01-02", c, [])).toEqual({ eur: "91000.0", basis: "jour", from: "2026-01-02" });
  });
  it("date ancienne : bougie hebdomadaire ; jour sans cotation : null", () => {
    const daily = parseOhlc(ohlc);
    const weekly = parseOhlc({
      error: [],
      result: { X: [[day("2020-03-05"), "1", "1", "1", "8000", "7900", "1", 1]] },
    });
    expect(findPrice("2020-03-08", daily, weekly)).toEqual({ eur: "7900", basis: "semaine", from: "2020-03-05" });
    expect(findPrice("2020-03-12", daily, weekly)).toBeNull();
    expect(findPrice("2026-01-05", daily, weekly)).toBeNull();
  });
  it("réponse invalide refusée", () => {
    expect(() => parseOhlc({ error: ["EQuery:Unknown asset pair"] })).toThrow();
  });
});
