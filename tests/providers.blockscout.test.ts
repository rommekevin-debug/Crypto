import { describe, expect, it } from "vitest";
import {
  BlockscoutProvider,
  decodeCursor,
  encodeCursor,
  ETH_TOKENS,
  parseBsTags,
  parseBsTokenTransferPage,
  parseBsTxPage,
  parseLegacyBalance,
  parseLegacyFirstTimestamp,
} from "@/lib/providers/ethereum/blockscout";
import type { HttpGetter } from "@/lib/providers/types";
import { UpstreamNotFoundError } from "@/lib/http/errors";
import address from "./fixtures/blockscout/address.json";
import counters from "./fixtures/blockscout/counters.json";
import tokenbalance from "./fixtures/blockscout/tokenbalance-usdt.json";
import tokentxAsc from "./fixtures/blockscout/tokentx-asc.json";
import tokenTransfers from "./fixtures/blockscout/token-transfers-usdt.json";
import transactions from "./fixtures/blockscout/transactions.json";
import txlistAsc from "./fixtures/blockscout/txlist-asc.json";

const V = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const EXPLORER = "https://eth.blockscout.com";
const SRC = "Blockscout";

describe("Blockscout : transactions ETH", () => {
  const page = parseBsTxPage(transactions, V, EXPLORER, SRC);

  it("entrante : montant en wei, contrepartie, date UTC", () => {
    expect(page.items[0]).toMatchObject({
      chain: "ethereum",
      direction: "in",
      asset: "ETH",
      raw: "500000000000000",
      decimals: 18,
      status: "confirmed",
      time: "2026-11-29T20:11:35.000Z",
      counterparties: ["0x7e2dE15693687bB6303A38cAB9d52eDb5871951f"],
    });
    expect(page.items[0].explorerUrl).toBe(`${EXPLORER}/tx/${page.items[0].txid}`);
  });

  it("sortante : la contrepartie est le destinataire", () => {
    const t = page.items[2];
    expect(t.direction).toBe("out");
    expect(t.counterparties[0].toLowerCase()).toMatch(/^0x231b0e/);
  });

  it("comparaison d'adresses insensible à la casse", () => {
    const p = parseBsTxPage(transactions, V.toLowerCase(), EXPLORER, SRC);
    expect(p.items.map((i) => i.direction)).toEqual(page.items.map((i) => i.direction));
  });

  it("curseur de pagination opaque, aller-retour", () => {
    expect(page.nextCursor).not.toBeNull();
    expect(decodeCursor(page.nextCursor!)).toEqual({
      index: "120",
      value: "0",
      hash: "0x91f18ccf6a54bfefd1a876b2e286540b53b991a17976204a3bb14c5d53473e69",
      inserted_at: "2026-10-18T20:50:47.964007Z",
      block_number: "26221951",
      fee: "1043614631720",
    });
  });

  it("refuse un curseur forgé", () => {
    expect(() => decodeCursor("pas-du-base64-json")).toThrow("curseur");
    expect(() => decodeCursor(encodeCursor({ "BAD KEY": "x" })!)).toThrow("curseur");
  });

  it("transaction échouée", () => {
    const failed = structuredClone(transactions);
    failed.items[0].status = "error";
    failed.items[0].result = "Reverted";
    expect(parseBsTxPage(failed, V, EXPLORER, SRC).items[0].status).toBe("failed");
  });
});

describe("Blockscout : transferts USDT (ERC-20)", () => {
  const page = parseBsTokenTransferPage(tokenTransfers, V, EXPLORER, SRC);

  it("montant avec les 6 décimales du jeton", () => {
    expect(page.items[0]).toMatchObject({
      direction: "in",
      asset: "USDT",
      contract: ETH_TOKENS.USDT.contract,
      raw: "5000000",
      decimals: 6,
      time: "2026-11-28T16:01:11.000Z",
      counterparties: ["0x2787bdEE94188a69fc078239Bb99863aC28811a7"],
    });
    expect(page.items[4].raw).toBe("10000000");
  });

  it("pagination conservée", () => {
    expect(decodeCursor(page.nextCursor!)).toMatchObject({ token: ETH_TOKENS.USDT.contract });
  });
});

describe("Blockscout : fiche adresse", () => {
  it("étiquettes publiques de la source, avec leur origine", () => {
    const r = parseBsTags(address, SRC);
    expect(r.balance).toBe("5801590281237777884");
    expect(r.isContract).toBe(true);
    expect(r.tags.map((t) => t.label)).toContain("ENS : vitalik.eth");
    expect(r.tags.every((t) => t.source.includes("Blockscout"))).toBe(true);
  });

  it("première activité (API compatible Etherscan, tri croissant)", () => {
    expect(parseLegacyFirstTimestamp(txlistAsc, SRC)).toBe(new Date(1443428683 * 1000).toISOString());
    expect(parseLegacyFirstTimestamp(tokentxAsc, SRC)).toBe(new Date(1463656180 * 1000).toISOString());
    expect(parseLegacyFirstTimestamp({ status: "0", message: "No transactions found", result: [] }, SRC)).toBeNull();
  });

  it("solde de jeton", () => {
    expect(parseLegacyBalance(tokenbalance, SRC)).toBe("337290488");
  });

  it("fournisseur complet : première activité = la plus ancienne des deux sources", async () => {
    const urls: string[] = [];
    const http: HttpGetter = {
      async getJson(url) {
        urls.push(url);
        const u = new URL(url);
        if (u.pathname === `/api/v2/addresses/${V}`) return address;
        if (u.pathname.endsWith("/counters")) return counters;
        if (u.pathname.endsWith("/transactions")) return transactions;
        if (u.pathname.endsWith("/token-transfers")) return tokenTransfers;
        if (u.searchParams.get("action") === "tokenbalance") return tokenbalance;
        if (u.searchParams.get("action") === "txlist") return txlistAsc;
        if (u.searchParams.get("action") === "tokentx") return tokentxAsc;
        throw new Error(url);
      },
    };
    const s = await new BlockscoutProvider("https://eth.blockscout.com", EXPLORER, "secret").getAddressSummary(V, http);
    expect(s.firstSeen).toBe("2015-09-28T08:24:43.000Z");
    expect(s.lastSeen).toBe("2026-11-29T20:11:35.000Z");
    expect(s.txCount).toBe(78449);
    expect(s.balances.map((b) => b.asset)).toEqual(["ETH", "USDT", "USDC"]);
    expect(urls.every((u) => new URL(u).searchParams.get("apikey") === "secret")).toBe(true);
  });

  it("adresse jamais utilisée (404) : fiche vide, pas d'erreur", async () => {
    const http: HttpGetter = {
      async getJson(url) {
        const u = new URL(url);
        if (u.pathname.startsWith("/api/v2/")) throw new UpstreamNotFoundError(SRC);
        return { status: "1", message: "OK", result: "0" };
      },
    };
    const s = await new BlockscoutProvider("https://eth.blockscout.com", EXPLORER, null).getAddressSummary(V, http);
    expect(s.txCount).toBe(0);
    expect(s.firstSeen).toBeNull();
    expect(s.balances[0].raw).toBe("0");
  });
});

describe("Blockscout : étiquettes des contreparties livrées avec les transferts", () => {
  const ME = "0x8Ec6A153F3c386A62528B12E12e016921Bc4B176";
  const item = (to: Record<string, unknown>) => ({
    transaction_hash: "0x01",
    from: { hash: ME },
    to,
    timestamp: "2026-12-01T21:18:59.000000Z",
    block_number: 1,
    total: { value: "5550", decimals: "6" },
    token: { address_hash: ETH_TOKENS.USDT.contract, symbol: "USDT", decimals: "6" },
  });
  it("nom + étiquette générique « Exchange » → plateforme ; sans catégorie reconnue → rien", () => {
    const page = parseBsTokenTransferPage(
      {
        items: [
          item({
            hash: "0xAAA",
            metadata: {
              tags: [
                { name: "MEXC 21", tagType: "name" },
                { name: "Exchange", tagType: "generic" },
              ],
            },
          }),
          item({ hash: "0xBBB", public_tags: [{ display_name: "Bridge" }], name: "TokenBridge" }),
          item({ hash: "0xCCC", metadata: { tags: [{ name: "Some Wallet", tagType: "name" }] } }),
        ],
        next_page_params: null,
      },
      ME,
      EXPLORER,
      SRC,
    );
    expect(page.counterpartyTags).toEqual({
      "0xAAA": [{ label: "MEXC 21", category: "plateforme" }],
      "0xBBB": [{ label: "TokenBridge", category: "pont" }],
    });
  });
});
