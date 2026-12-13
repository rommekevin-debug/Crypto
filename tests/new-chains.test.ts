import { readFileSync } from "node:fs";
import { sha256 } from "@noble/hashes/sha2.js";
import { base58xrp, base64url, bech32 } from "@scure/base";
import { describe, expect, it } from "vitest";
import { classify } from "@/app/recherche/search-form";
import { detectAddress, detectTxid } from "@/lib/chains/detect";
import { bchFromLegacy, detectShielded, tonFromRaw, tonToRaw } from "@/lib/chains/formats";
import { CHAINS, NATIVE_ASSET } from "@/lib/chains/types";
import { pricePair } from "@/lib/prices/pairs";
import { parseTonTx, TON_USDT } from "@/lib/providers/ton/toncenter";
import { BlockchairProvider, blockchairToMempool } from "@/lib/providers/utxo/blockchair";
import type { HttpGetter } from "@/lib/providers/types";
import { parseXrpPayment } from "@/lib/providers/xrp/xrpl";

const fixture = (p: string) => JSON.parse(readFileSync(`tests/fixtures/${p}`, "utf8"));

describe("détection des adresses des nouveaux réseaux", () => {
  it("Dogecoin (D…), avec faute de frappe signalée", () => {
    expect(detectAddress("DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L")).toEqual({
      ok: true,
      chain: "dogecoin",
      address: "DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L",
      kind: "doge-p2pkh",
    });
    const r = detectAddress("DH5yaieqoZN36fDVciNyRueRGvGLR3mr7M");
    expect(r.ok).toBe(false);
  });

  it("Bitcoin Cash : CashAddr avec ou sans préfixe, ancien format converti avec « bitcoincash: »", () => {
    const cash = "qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a";
    expect(detectAddress(cash)).toMatchObject({ ok: true, chain: "bitcoincash", address: cash, kind: "bch-p2pkh" });
    expect(detectAddress(`bitcoincash:${cash}`)).toMatchObject({ ok: true, chain: "bitcoincash", address: cash });
    expect(detectAddress(`bitcoincash:${cash.toUpperCase()}`)).toMatchObject({ ok: true, address: cash });
    // Même adresse au format « legacy » (vecteur de test de la spécification CashAddr) : seule, c'est une adresse Bitcoin.
    expect(detectAddress("1BpEi6DfDAUFd7GtittLSdBeYJvcoaVggu")).toMatchObject({ ok: true, chain: "bitcoin" });
    expect(detectAddress("bitcoincash:1BpEi6DfDAUFd7GtittLSdBeYJvcoaVggu")).toMatchObject({
      ok: true,
      chain: "bitcoincash",
      address: cash,
    });
    expect(detectAddress(cash.slice(0, -1) + (cash.endsWith("p") ? "q" : "p")).ok).toBe(false);
  });

  it("conversion de l'ancien format Bitcoin Cash", () => {
    const hash160 = new Uint8Array(20);
    expect(bchFromLegacy(hash160, false)).toMatch(/^q[02-9ac-hj-np-z]{41}$/);
  });

  it("Zcash transparent (t1…) suivi ; blindé (zs1…) reconnu, non traçable", () => {
    expect(detectAddress("t1Tx4J86vRDvDfoDQQGJwfsWp53r4qpLLnM")).toMatchObject({
      ok: true,
      chain: "zcash",
      kind: "zec-t1",
    });
    const zs = bech32.encode("zs", bech32.toWords(new Uint8Array(43).fill(7)), 120);
    expect(detectShielded(zs)).toEqual({ ok: true, address: zs, kind: "zec-sapling" });
    const r = detectAddress(zs);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(/Pirate Chain.*pas de suivi possible/);
    const c = classify(zs);
    expect(c).toMatchObject({ kind: "monero", zcash: true, href: `/adresse#${zs}` });
  });

  it("XRP : adresse r…, et X-adresse convertie en r…", () => {
    const r = "rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh";
    expect(detectAddress(r)).toEqual({ ok: true, chain: "xrp", address: r, kind: "xrp" });
    // X-adresse construite à partir du même compte, avec le tag 12345.
    const account = base58xrp.decode(r).slice(1, 21);
    const body = new Uint8Array([0x05, 0x44, ...account, 1, 0x39, 0x30, 0, 0, 0, 0, 0, 0]);
    const sum = sha256(sha256(body)).slice(0, 4);
    const x = base58xrp.encode(new Uint8Array([...body, ...sum]));
    expect(x.startsWith("X")).toBe(true);
    expect(detectAddress(x)).toMatchObject({ ok: true, chain: "xrp", address: r });
    expect(detectAddress(r.slice(0, -1) + "j").ok).toBe(false);
  });

  it("TON : EQ…, UQ… et 0:… donnent la même forme EQ…", () => {
    const raw = "0:B113A994B5024A16719F69139328EB759596C38A25F59028B146FECDC3621DFE";
    expect(tonFromRaw(raw)).toBe(TON_USDT);
    expect(tonToRaw(TON_USDT)).toBe(raw.toLowerCase());
    expect(detectAddress(raw)).toMatchObject({ ok: true, chain: "ton", address: TON_USDT });
    // Forme « non rebondissante » UQ… du même compte.
    const b = base64url.decode(TON_USDT);
    b[0] = 0x51;
    let crc = 0;
    for (const x of b.slice(0, 34)) {
      crc ^= x << 8;
      for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    b[34] = crc >> 8;
    b[35] = crc & 0xff;
    const uq = base64url.encode(b);
    expect(uq.startsWith("UQ")).toBe(true);
    expect(detectAddress(uq)).toMatchObject({ ok: true, chain: "ton", address: TON_USDT });
    expect(detectAddress(TON_USDT.slice(0, -1) + "t").ok).toBe(false);
  });

  it("les anciens formats restent reconnus comme avant", () => {
    expect(detectAddress("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toMatchObject({ ok: true, chain: "bitcoin" });
    expect(detectAddress("TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81")).toMatchObject({ ok: true, chain: "tron" });
    expect(detectAddress("optimism:0x9f8c163cBA728e99993ABe7495F06c0A3c8Ac8b9")).toMatchObject({
      ok: true,
      chain: "optimism",
    });
    expect(detectAddress("avalanche:0x9f8c163cBA728e99993ABe7495F06c0A3c8Ac8b9")).toMatchObject({
      ok: true,
      chain: "avalanche",
    });
  });
});

describe("identifiants de transaction", () => {
  it("TON en base64 ; XRP (majuscules) essayé en premier", () => {
    expect(detectTxid("TzU/laNzl040xhfgCCvNqHc6uJcE1zEnlNyTqsfvXbc=")).toMatchObject({ ok: true, candidates: ["ton"] });
    const t = detectTxid("4D9E6558FF18D4F788F598D7B86A65B2FEF19A063C9B5374FF505B730669117E");
    expect(t && t.ok && t.candidates[0]).toBe("xrp");
  });
});

describe("chaque réseau a son actif natif et son cours en euros", () => {
  it.each(CHAINS)("%s", (c) => {
    expect(NATIVE_ASSET[c].symbol).toBeTruthy();
    expect(pricePair(c, null)).not.toBeNull();
  });
  it("USDT sur TON : jeton officiel valorisé", () => {
    expect(pricePair("ton", TON_USDT)).toBe("USDTEUR");
  });
});

describe("Blockchair (Dogecoin, Bitcoin Cash, Zcash)", () => {
  const bch = fixture("blockchair/bch-tx.json");
  const hash = Object.keys(bch.data)[0];

  it("conversion au format Bitcoin : entrées, sorties, frais", () => {
    const m = blockchairToMempool(bch.data[hash]);
    expect(m.txid).toBe(hash);
    expect(m.vin).toHaveLength(3);
    expect(m.vout[0]).toMatchObject({
      scriptpubkey_address: "qp6d2zunuartf79ga3tgyzh9v2ezeqlqhsh2hjx687",
      value: 4355911,
    });
    expect(m.status).toEqual({
      confirmed: true,
      block_height: 980809,
      block_time: Date.parse("2026-12-08T10:13:01Z") / 1000,
    });
  });

  it("liste d'une adresse : 2 appels (adresse, puis détail des transactions)", async () => {
    const urls: string[] = [];
    const http: HttpGetter = {
      async getJson(url) {
        urls.push(url);
        if (url.includes("/dashboards/address/"))
          return {
            data: {
              qp6d2zunuartf79ga3tgyzh9v2ezeqlqhsh2hjx687: {
                address: { balance: 1, transaction_count: 1 },
                transactions: [hash],
              },
            },
            context: { code: 200 },
          };
        return bch;
      },
    };
    const p = new BlockchairProvider("https://api.blockchair.com", "bitcoincash");
    const page = await p.getTransfers(
      "qp6d2zunuartf79ga3tgyzh9v2ezeqlqhsh2hjx687",
      { asset: "native", cursor: null },
      http,
    );
    expect(urls).toEqual([
      "https://api.blockchair.com/bitcoin-cash/dashboards/address/qp6d2zunuartf79ga3tgyzh9v2ezeqlqhsh2hjx687?limit=10&offset=0",
      `https://api.blockchair.com/bitcoin-cash/dashboards/transactions/${hash}`,
    ]);
    expect(page.items[0]).toMatchObject({ chain: "bitcoincash", direction: "in", raw: "4355911", asset: "BCH" });
    expect(page.nextCursor).toBeNull();
  });

  it("Zcash : l'argent parti vers la partie blindée est signalé (et compté comme une sortie)", async () => {
    const tx = {
      transaction: { hash: "a".repeat(64), block_id: 10, time: "2026-12-01 10:00:00", fee: 10000, is_coinbase: false },
      inputs: [{ recipient: "t1Tx4J86vRDvDfoDQQGJwfsWp53r4qpLLnM", value: 100010000, type: "pubkeyhash" }],
      outputs: [],
    };
    const http: HttpGetter = {
      async getJson(url) {
        if (url.includes("/dashboards/address/"))
          return {
            data: {
              t1Tx4J86vRDvDfoDQQGJwfsWp53r4qpLLnM: {
                address: { balance: 0, transaction_count: 1 },
                transactions: [tx.transaction.hash],
              },
            },
            context: { code: 200 },
          };
        return { data: { [tx.transaction.hash]: tx }, context: { code: 200 } };
      },
    };
    const p = new BlockchairProvider("https://api.blockchair.com", "zcash");
    const [t] = (await p.getTransfers("t1Tx4J86vRDvDfoDQQGJwfsWp53r4qpLLnM", { asset: "native", cursor: null }, http))
      .items;
    expect(t).toMatchObject({
      direction: "out",
      raw: "100010000",
      note: "1 ZEC partis vers la partie blindée (destinataire et montant masqués)",
    });
  });
});

describe("XRP Ledger", () => {
  it("paiement reçu avec tag de destination", () => {
    const r = fixture("xrpl/account_tx.json").result.transactions;
    const t = r
      .map((e: never) => parseXrpPayment(e, "rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh", "https://livenet.xrpl.org"))
      .find(Boolean);
    expect(t).toMatchObject({
      chain: "xrp",
      direction: "in",
      asset: "XRP",
      decimals: 6,
      note: expect.stringMatching(/^Tag de destination : \d+/),
    });
    expect(t.time).toMatch(/^20\d\d-/);
  });
});

describe("TON", () => {
  it("paiement TON reçu avec commentaire ; messages techniques ignorés", () => {
    const txs = fixture("toncenter/transactions.json").transactions;
    const me = tonFromRaw(txs[0].account)!;
    const parsed = txs.map((t: never) => parseTonTx(t, me, "https://tonviewer.com"));
    const inn = parsed.find((t: { direction?: string } | null) => t?.direction === "in");
    expect(inn).toMatchObject({
      chain: "ton",
      asset: "TON",
      decimals: 9,
      raw: "70000000",
      note: "Commentaire : « refill »",
    });
    expect(inn.txid).toMatch(/^[0-9a-f]{64}$/);
    // Notification de jeton (1 nanoton) et envoi de frais vers son propre portefeuille de jetons : pas des paiements TON.
    expect(parsed.filter(Boolean)).toHaveLength(1);
  });
});
