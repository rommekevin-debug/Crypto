import { readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AssetIcon, ChainIcon } from "@/components/ui/crypto-icon";
import { CHAINS } from "@/lib/chains/types";

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("icônes des réseaux et des jetons", () => {
  it("chaque réseau pris en charge a son icône locale", () => {
    const files = readdirSync("public/crypto");
    for (const c of CHAINS) {
      expect(files).toContain(`chain-${c}.svg`);
      expect(html(createElement(ChainIcon, { chain: c }))).toContain(`/crypto/chain-${c}.svg`);
    }
    expect(files).toContain("LICENSE.txt");
  });

  it("actif natif : logo du jeton du réseau", () => {
    expect(html(createElement(AssetIcon, { chain: "base", contract: null, asset: "ETH" }))).toContain(
      "/crypto/token-eth.svg",
    );
    expect(html(createElement(AssetIcon, { chain: "bsc", contract: null, asset: "BNB" }))).toContain(
      "/crypto/token-bnb.svg",
    );
  });

  it("USDT officiel : logo ; même nom sur un autre contrat : pastille « jeton non vérifié »", () => {
    const official = html(
      createElement(AssetIcon, { chain: "tron", contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", asset: "USDT" }),
    );
    expect(official).toContain("/crypto/token-usdt.svg");
    const fake = html(
      createElement(AssetIcon, { chain: "tron", contract: "TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX", asset: "USDT" }),
    );
    expect(fake).not.toContain("<img");
    expect(fake).toContain("Jeton non vérifié");
    // Bon contrat mais mauvais réseau : non vérifié non plus.
    const wrongChain = html(
      createElement(AssetIcon, { chain: "ethereum", contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", asset: "USDT" }),
    );
    expect(wrongChain).toContain("Jeton non vérifié");
  });
});
