import { describe, expect, it } from "vitest";
import { DECIMALS, formatFr, formatUnits, parseUnits } from "@/lib/amounts";

describe("conversion des montants", () => {
  it("satoshis → BTC", () => {
    expect(formatUnits(5000000000, DECIMALS.BTC)).toBe("50");
    expect(formatUnits("18283564", DECIMALS.BTC)).toBe("0.18283564");
    expect(formatUnits(1, DECIMALS.BTC)).toBe("0.00000001");
    expect(formatUnits(0, DECIMALS.BTC)).toBe("0");
  });

  it("wei → ETH sans perte de précision", () => {
    expect(formatUnits("1000000000000000000", DECIMALS.ETH)).toBe("1");
    expect(formatUnits("500000000000000", DECIMALS.ETH)).toBe("0.0005");
    expect(formatUnits("123456789012345678901234567", DECIMALS.ETH)).toBe("123456789.012345678901234567");
    expect(formatUnits("1", DECIMALS.ETH)).toBe("0.000000000000000001");
  });

  it("sun → TRX", () => {
    expect(formatUnits("1000000", DECIMALS.TRX)).toBe("1");
    expect(formatUnits("1500001", DECIMALS.TRX)).toBe("1.500001");
  });

  it("décimales des jetons (USDT/USDC : 6, jeton à 0 décimale)", () => {
    expect(formatUnits("5000000", 6)).toBe("5");
    expect(formatUnits("337290488", 6)).toBe("337.290488");
    expect(formatUnits("42", 0)).toBe("42");
  });

  it("montants négatifs (solde net sortant)", () => {
    expect(formatUnits(-14293, 8)).toBe("-0.00014293");
  });

  it("refuse les entrées non entières", () => {
    expect(() => formatUnits("1.5", 8)).toThrow();
    expect(() => formatUnits(1.5, 8)).toThrow();
    expect(() => formatUnits("1e18", 18)).toThrow();
  });

  it("saisie utilisateur → montant brut (virgule ou point)", () => {
    expect(parseUnits("0,5", 8)).toBe(BigInt(50000000));
    expect(parseUnits("1.000001", 6)).toBe(BigInt(1000001));
    expect(parseUnits("1000", 18)).toBe(BigInt("1000000000000000000000"));
    expect(parseUnits(".5", 6)).toBe(BigInt(500000));
    expect(parseUnits("2.50", 2)).toBe(BigInt(250));
    expect(() => parseUnits("0.0000000001", 8)).toThrow("Trop de décimales");
    expect(() => parseUnits("abc", 8)).toThrow();
    expect(() => parseUnits("", 8)).toThrow();
  });

  it("aller-retour exact", () => {
    for (const [raw, d] of [
      ["123456789", 8],
      ["1", 18],
      ["999999999999", 6],
    ] as const) {
      expect(parseUnits(formatUnits(raw, d), d)).toBe(BigInt(raw));
    }
  });

  it("affichage français", () => {
    expect(formatFr("123456789012345", 6)).toBe("123 456 789,012345");
    expect(formatFr(50000000, 8)).toBe("0,5");
  });
});

describe("comparaison au montant minimal", () => {
  it("quel que soit le nombre de décimales", async () => {
    const { isAtLeast } = await import("@/lib/amounts");
    expect(isAtLeast("5000000", 6, "5")).toBe(true);
    expect(isAtLeast("4999999", 6, "5")).toBe(false);
    expect(isAtLeast("1", 18, "0.000000000000000001")).toBe(true);
    expect(isAtLeast("1", 6, "0.0000001")).toBe(true);
    expect(isAtLeast("0", 6, "0.0000001")).toBe(false);
    expect(isAtLeast("39015", 8, "0,0004")).toBe(false);
    expect(isAtLeast("40000", 8, "0,0004")).toBe(true);
    expect(() => isAtLeast("1", 6, "1e3")).toThrow();
  });
});
