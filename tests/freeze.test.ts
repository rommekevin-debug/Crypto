import { describe, expect, it } from "vitest";
import { BlockscoutProvider } from "@/lib/providers/ethereum/blockscout";
import { parseBoolResult, TronGridProvider, tronAbiAddress } from "@/lib/providers/tron/trongrid";
import type { HttpGetter } from "@/lib/providers/types";

const V = "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe";
const ONE = `0x${"0".repeat(63)}1`;
const ZERO = `0x${"0".repeat(64)}`;

describe("gel des jetons stables", () => {
  it("décodage du booléen et de l'adresse Tron", () => {
    expect(parseBoolResult(ONE)).toBe(true);
    expect(parseBoolResult(ZERO.slice(2))).toBe(false);
    expect(parseBoolResult("0x")).toBeNull();
    // Adresse du contrat USDT Tron : 41a614f803b6fd780986a42c78ec9c7f77e6ded13c
    expect(tronAbiAddress("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t")).toBe(`${"0".repeat(24)}a614f803b6fd780986a42c78ec9c7f77e6ded13c`);
  });

  it("Ethereum : USDT (Tether) et USDC (Circle) lus par eth_call, en POST", async () => {
    const calls: { url: string; body: unknown }[] = [];
    const http: HttpGetter = {
      async getJson(url, { body }) {
        calls.push({ url, body });
        const data = (body as { params: [{ data: string }] }).params[0].data;
        return { jsonrpc: "2.0", id: 1, result: data.startsWith("0xe47d6060") ? ONE : ZERO };
      },
    };
    const r = await new BlockscoutProvider("https://eth.blockscout.com", "https://eth.blockscout.com", null).getFreezeStatus(V, http);
    expect(r).toEqual([
      { asset: "USDT", contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7", issuer: "Tether", frozen: true },
      { asset: "USDC", contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", issuer: "Circle", frozen: false },
    ]);
    expect(calls[0].url).toBe("https://eth.blockscout.com/api/eth-rpc");
    expect(JSON.stringify(calls[0].body)).toContain(V.toLowerCase().slice(2));
  });

  it("réseau secondaire : USDC seul ; erreur de source → vérification impossible (null)", async () => {
    const http: HttpGetter = {
      async getJson() {
        throw new Error("indisponible");
      },
    };
    const r = await new BlockscoutProvider("https://api.blockscout.com/8453", "https://base.blockscout.com", "k", "Blockscout (Base)", "base").getFreezeStatus(V, http);
    expect(r).toEqual([{ asset: "USDC", contract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", issuer: "Circle", frozen: null }]);
  });

  it("Tron : USDT lu par triggerconstantcontract", async () => {
    const http: HttpGetter = {
      async getJson(url, { body }) {
        expect(url).toBe("https://api.trongrid.io/wallet/triggerconstantcontract");
        expect(body).toMatchObject({ function_selector: "isBlackListed(address)", contract_address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" });
        return { constant_result: [ONE.slice(2)], result: { result: true } };
      },
    };
    const r = await new TronGridProvider("https://api.trongrid.io", "https://tronscan.org/#").getFreezeStatus("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", http);
    expect(r[0]).toMatchObject({ asset: "USDT", issuer: "Tether", frozen: true });
  });
});
