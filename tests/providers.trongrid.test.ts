import { describe, expect, it } from "vitest";
import type { HttpGetter } from "@/lib/providers/types";
import { UpstreamError } from "@/lib/http/errors";
import {
  parseTgAccount,
  parseTgTrc20Page,
  parseTgTxPage,
  tronHexToBase58,
  TronGridProvider,
} from "@/lib/providers/tron/trongrid";
import account from "./fixtures/trongrid/account.json";
import accountEmpty from "./fixtures/trongrid/account-empty.json";
import transactions from "./fixtures/trongrid/transactions.json";
import trc20 from "./fixtures/trongrid/trc20-usdt.json";

// Adresse inscrite sur la liste OFAC SDN (Digital Currency Address - TRX). Réponses enregistrées le 2026-12-03.
const A = "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81";
const EXPLORER = "https://tronscan.org/#";
const SRC = "TronGrid";

describe("Tron : adresses hexadécimales", () => {
  it("convertit 41… en T…", () => {
    expect(tronHexToBase58("418be1904f7e8d196ef670835e2893be5f75c1e63e")).toBe(A);
    expect(tronHexToBase58("41a614f803b6fd780986a42c78ec9c7f77e6ded13c")).toBe("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
  });
  it("laisse intacte une valeur non reconnue", () => {
    expect(tronHexToBase58("zz")).toBe("zz");
  });
});

describe("TronGrid : compte", () => {
  it("soldes exacts TRX et USDT (contrôlés sur un nœud Tron public indépendant)", () => {
    expect(parseTgAccount(account, SRC)).toEqual({
      exists: true,
      balanceSun: "416036163",
      usdtRaw: "212922804915554",
      createdAt: "2021-03-05T08:12:12.000Z",
      isContract: false,
    });
  });
  it("compte non activé", () => {
    expect(parseTgAccount(accountEmpty, SRC)).toMatchObject({ exists: false, balanceSun: "0", usdtRaw: "0" });
  });
  it("format inattendu → erreur claire", () => {
    expect(() => parseTgAccount({ foo: 1 }, SRC)).toThrow(UpstreamError);
    expect(() => parseTgAccount({ success: false, data: [] }, SRC)).toThrow(/refusée/);
  });
});

describe("TronGrid : transactions TRX", () => {
  const page = parseTgTxPage(transactions, A, EXPLORER, SRC);
  it("ne garde que les virements TRX (15 sur 30 opérations)", () => {
    expect(page.items).toHaveLength(15);
    expect(page.items.every((t) => t.asset === "TRX" && t.decimals === 6)).toBe(true);
  });
  it("première ligne : montant en sun, contrepartie lisible, date UTC, lien", () => {
    expect(page.items[0]).toMatchObject({
      chain: "tron",
      txid: expect.stringMatching(/^5161539809d2adbe/),
      direction: "in",
      raw: "100",
      blockHeight: 87693297,
      time: new Date(1793753520000).toISOString(),
      status: "confirmed",
      counterparties: ["TE6reimjB1UHE3p3mJMY6vfn5Pf8888888"],
    });
    expect(page.items[0].explorerUrl).toBe(`${EXPLORER}/transaction/${page.items[0].txid}`);
  });
  it("curseur de page suivante", () => {
    expect(page.nextCursor).toMatch(/^[A-Za-z0-9]+$/);
  });
  it("sortant, échoué, et appel de contrat avec TRX", () => {
    const base = {
      txID: "ab".repeat(32),
      blockNumber: 1,
      block_timestamp: 1700000000000,
      ret: [{ contractRet: "REVERT" }],
      raw_data: {
        contract: [
          {
            type: "TriggerSmartContract",
            parameter: {
              value: {
                owner_address: "418be1904f7e8d196ef670835e2893be5f75c1e63e",
                contract_address: "41a614f803b6fd780986a42c78ec9c7f77e6ded13c",
                call_value: 5000000,
              },
            },
          },
        ],
      },
    };
    const p = parseTgTxPage({ success: true, data: [base], meta: {} }, A, EXPLORER, SRC);
    expect(p.items[0]).toMatchObject({
      direction: "out",
      status: "failed",
      raw: "5000000",
      counterparties: ["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"],
    });
    expect(p.nextCursor).toBeNull();
  });
});

describe("TronGrid : USDT TRC-20", () => {
  const page = parseTgTrc20Page(trc20, A, EXPLORER, SRC);
  it("transferts USDT, 6 décimales", () => {
    expect(page.items).toHaveLength(20);
    expect(page.items[0]).toMatchObject({
      direction: "in",
      asset: "USDT",
      contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
      raw: "10000",
      decimals: 6,
      time: new Date(1786417131000).toISOString(),
      counterparties: ["TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9"],
    });
  });
  it("ignore les événements Approval", () => {
    const d = structuredClone(trc20) as { data: { type?: string }[] };
    d.data[0].type = "Approval";
    expect(parseTgTrc20Page(d, A, EXPLORER, SRC).items).toHaveLength(19);
  });
});

describe("TronGridProvider", () => {
  const calls: string[] = [];
  const http: HttpGetter = {
    async getJson(url) {
      calls.push(url);
      if (url.includes("/transactions/trc20")) return trc20;
      if (url.includes("/transactions")) return transactions;
      return url.includes(A) ? account : accountEmpty;
    },
  };
  const p = new TronGridProvider("https://api.trongrid.io", EXPLORER, SRC);

  it("fiche : soldes, activation, dernière activité", async () => {
    const s = await p.getAddressSummary(A, http);
    expect(s.balances).toEqual([
      { asset: "TRX", contract: null, raw: "416036163", decimals: 6 },
      { asset: "USDT", contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", raw: "212922804915554", decimals: 6 },
    ]);
    expect(s.firstSeen).toBe("2021-03-05T08:12:12.000Z");
    expect(s.lastSeen).toBe(new Date(1793753520000).toISOString());
    expect(s.explorerUrl).toBe(`${EXPLORER}/address/${A}`);
  });
  it("compte non activé : aucune requête de transactions", async () => {
    calls.length = 0;
    const s = await p.getAddressSummary("TENmqTAY51Y4SEmUwZsYhPSeb4uUhrAtXD", http);
    expect(s.firstSeenNote).toMatch(/non activé/);
    expect(calls).toHaveLength(1);
  });
  it("pagination et filtre USDT dans l'URL ; clé jamais dans l'URL", async () => {
    calls.length = 0;
    await p.getTransfers(A, { asset: "USDT", cursor: "abc123" }, http);
    const u = new URL(calls[0]);
    expect(u.searchParams.get("fingerprint")).toBe("abc123");
    expect(u.searchParams.get("contract_address")).toBe("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
    expect(u.searchParams.get("only_confirmed")).toBe("true");
    expect(calls[0]).not.toMatch(/key/i);
  });
  it("refuse un curseur suspect", async () => {
    await expect(p.getTransfers(A, { asset: "native", cursor: "a&b=c" }, http)).rejects.toThrow(/curseur/);
  });
});
