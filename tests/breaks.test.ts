import { describe, expect, it } from "vitest";
import { coinJoinInfo, swapInfo } from "@/lib/breaks";

const io = (value: string, address = "a") => ({ address, value, scriptType: "v0_p2wpkh" });

describe("points de rupture", () => {
  it("CoinJoin : sorties de même montant et entrées multiples", () => {
    expect(
      coinJoinInfo({
        inputs: [io("1"), io("2"), io("3"), io("4")],
        outputs: [io("500"), io("500"), io("500"), io("77")],
      }),
    ).toEqual({ equalOutputs: 3, value: "500" });
    expect(coinJoinInfo({ inputs: [io("1"), io("2")], outputs: [io("500"), io("500"), io("500")] })).toBeNull();
    expect(coinJoinInfo({ inputs: [io("1"), io("2"), io("3")], outputs: [io("5"), io("6")] })).toBeNull();
  });

  it("échange : la même adresse envoie USDT et reçoit ETH", () => {
    const s = swapInfo([
      { from: "0xUser", to: "0xPool", asset: "USDT", contract: "0xdac", raw: "1000", decimals: 6 },
      { from: "0xPool", to: "0xuser", asset: "ETH", contract: null, raw: "5", decimals: 18 },
    ]);
    expect(s).toEqual({ address: "0xUser", sent: ["USDT"], received: ["ETH"] });
  });

  it("simple transfert : pas d'échange", () => {
    expect(swapInfo([{ from: "A", to: "B", asset: "USDT", contract: "c", raw: "1", decimals: 6 }])).toBeNull();
  });
});
