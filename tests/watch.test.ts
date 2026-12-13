import { describe, expect, it } from "vitest";
import { describeChange, fingerprintOf, type WatchState } from "@/lib/watch/fingerprint";

const s = (over: Partial<WatchState> = {}): WatchState => ({
  txCount: 10,
  tokenTransferCount: 2,
  lastSeen: "2026-12-01T10:00:00.000Z",
  balances: [{ asset: "USDT", raw: "5000000", decimals: 6 }],
  ...over,
});

describe("surveillance d'adresse", () => {
  it("premier contrôle : référence, pas d'alerte", () => {
    expect(describeChange(null, s())).toBeNull();
  });
  it("rien n'a bougé", () => {
    expect(describeChange(fingerprintOf(s()), s())).toBeNull();
  });
  it("nouvelles transactions et solde vidé", () => {
    const c = describeChange(
      fingerprintOf(s()),
      s({ txCount: 11, tokenTransferCount: 3, balances: [{ asset: "USDT", raw: "0", decimals: 6 }] }),
    );
    expect(c).toBe("2 nouvelles transactions ; solde USDT : 5 → 0");
  });
});
