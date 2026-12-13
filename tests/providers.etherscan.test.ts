import { describe, expect, it } from "vitest";
import {
  decodeAbiString,
  EtherscanProvider,
  parseEsTokenTx,
  parseEsTxList,
  unwrapList,
} from "@/lib/providers/ethereum/etherscan";
import { decodeCursor } from "@/lib/providers/ethereum/blockscout";
import type { HttpGetter } from "@/lib/providers/types";

const V = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const X = "0x1111111111111111111111111111111111111111";
const EXP = "https://polygonscan.com";
const SRC = "Etherscan (Polygon)";
const USDC = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";

const tx = (over: Record<string, string> = {}) => ({
  blockNumber: "65000000",
  timeStamp: "1764446400",
  hash: "0xabc",
  from: X,
  to: V.toLowerCase(),
  value: "1000000000000000000",
  isError: "0",
  txreceipt_status: "1",
  contractAddress: "",
  ...over,
});

describe("Etherscan : listes", () => {
  it("transaction entrante en POL, date UTC, contrepartie", () => {
    const p = parseEsTxList({ status: "1", message: "OK", result: [tx()] }, V, 1, EXP, SRC, "polygon");
    expect(p.items[0]).toMatchObject({
      chain: "polygon",
      direction: "in",
      asset: "POL",
      raw: "1000000000000000000",
      decimals: 18,
      status: "confirmed",
      time: "2025-11-29T20:00:00.000Z",
      counterparties: [X],
      explorerUrl: `${EXP}/tx/0xabc`,
    });
    expect(p.nextCursor).toBeNull(); // moins d'une page complète
  });

  it("sortante échouée", () => {
    const p = parseEsTxList(
      { status: "1", message: "OK", result: [tx({ from: V, to: X, isError: "1" })] },
      V,
      1,
      EXP,
      SRC,
      "polygon",
    );
    expect(p.items[0]).toMatchObject({ direction: "out", status: "failed", counterparties: [X] });
  });

  it("page complète : curseur vers la page suivante", () => {
    const p = parseEsTxList(
      { status: "1", message: "OK", result: Array.from({ length: 50 }, () => tx()) },
      V,
      3,
      EXP,
      SRC,
      "polygon",
    );
    expect(decodeCursor(p.nextCursor!)).toEqual({ page: "4" });
  });

  it("aucune transaction : liste vide, pas d'erreur", () => {
    expect(unwrapList({ status: "0", message: "No transactions found", result: [] }, SRC)).toEqual([]);
    expect(unwrapList({ status: "0", message: "No transactions found", result: null }, SRC)).toEqual([]);
  });

  it("clé invalide : erreur explicite", () => {
    expect(() => unwrapList({ status: "0", message: "NOTOK", result: "Invalid API Key (#err2)|1" }, SRC)).toThrow(
      /clé d.accès absente, invalide ou refusée/,
    );
  });

  it("transfert de jeton USDC", () => {
    const p = parseEsTokenTx(
      {
        status: "1",
        message: "OK",
        result: [
          {
            ...tx({ from: V, to: X, value: "2500000" }),
            contractAddress: USDC.toLowerCase(),
            tokenSymbol: "USDC",
            tokenDecimal: "6",
          },
        ],
      },
      V,
      1,
      EXP,
      SRC,
      "polygon",
    );
    expect(p.items[0]).toMatchObject({
      direction: "out",
      asset: "USDC",
      raw: "2500000",
      decimals: 6,
      contract: USDC.toLowerCase(),
    });
  });
});

describe("Etherscan : décodage", () => {
  it("chaîne ABI dynamique et bytes32", () => {
    const dyn =
      "0x" + "20".padStart(64, "0") + "4".padStart(64, "0") + Buffer.from("USDT").toString("hex").padEnd(64, "0");
    expect(decodeAbiString(dyn)).toBe("USDT");
    expect(decodeAbiString("0x" + Buffer.from("MKR").toString("hex").padEnd(64, "0"))).toBe("MKR");
    expect(decodeAbiString("0x")).toBeNull();
  });
});

describe("Etherscan : fournisseur", () => {
  it("transaction par txid : POL, transfert USDC décodé, frais, date du bloc", async () => {
    const urls: string[] = [];
    const http: HttpGetter = {
      async getJson(url) {
        urls.push(url);
        const a = new URL(url).searchParams.get("action");
        if (a === "eth_getTransactionByHash")
          return {
            jsonrpc: "2.0",
            id: 1,
            result: { hash: "0xabc", from: X, to: USDC, value: "0x0", blockNumber: "0x10" },
          };
        if (a === "eth_getTransactionReceipt")
          return {
            jsonrpc: "2.0",
            id: 1,
            result: {
              status: "0x1",
              gasUsed: "0x5208",
              effectiveGasPrice: "0x3b9aca00",
              logs: [
                {
                  address: USDC.toLowerCase(),
                  topics: [
                    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                    "0x000000000000000000000000" + X.slice(2),
                    "0x000000000000000000000000" + V.slice(2).toLowerCase(),
                  ],
                  data: "0x" + (2500000).toString(16).padStart(64, "0"),
                },
              ],
            },
          };
        if (a === "eth_getBlockByNumber") return { jsonrpc: "2.0", id: 1, result: { timestamp: "0x692b50c0" } };
        throw new Error("inattendu " + url);
      },
    };
    const p = new EtherscanProvider("https://api.etherscan.io", 137, EXP, "clé", SRC, "polygon");
    const d = await p.getTransaction("0xabc", http);
    expect(d).toMatchObject({
      chain: "polygon",
      status: "confirmed",
      blockHeight: 16,
      time: "2025-11-29T20:00:00.000Z",
      fee: { asset: "POL", raw: (BigInt(21000) * BigInt(1000000000)).toString() },
      movements: [{ from: X, to: V.toLowerCase(), asset: "USDC", raw: "2500000", decimals: 6 }],
    });
    expect(urls.every((u) => u.includes("chainid=137") && u.startsWith("https://api.etherscan.io/v2/api?"))).toBe(true);
  });

  it("txid inconnu : null", async () => {
    const http: HttpGetter = { getJson: async () => ({ jsonrpc: "2.0", id: 1, result: null }) };
    const p = new EtherscanProvider("https://api.etherscan.io", 137, EXP, "clé", SRC, "polygon");
    expect(await p.getTransaction("0xdead", http)).toBeNull();
  });
});
