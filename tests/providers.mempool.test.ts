import { describe, expect, it } from "vitest";
import {
  commonInputSuggestions,
  looksLikeCoinJoin,
  MempoolProvider,
  mempoolTxSchema,
  parseMempoolAddress,
  parseMempoolTx,
  parseMempoolTxPage,
} from "@/lib/providers/bitcoin/mempool";
import type { HttpGetter, Transfer } from "@/lib/providers/types";
import address from "./fixtures/mempool/address.json";
import txsChain from "./fixtures/mempool/txs-chain.json";
import txs from "./fixtures/mempool/txs.json";

const A = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const EXPLORER = "https://mempool.space";

describe("mempool.space : fiche adresse", () => {
  it("calcule le solde exact en satoshis et le nombre de transactions", () => {
    const r = parseMempoolAddress(address, "mempool.space");
    // 18 283 564 reçus − 14 293 dépensés (vérifié sur mempool.space le 03/12/2026)
    expect(r.balance).toBe("18269271");
    expect(r.txCount).toBe(130);
  });

  it("rejette une réponse au format inattendu", () => {
    expect(() => parseMempoolAddress({ foo: 1 }, "mempool.space")).toThrow("format inattendu");
  });
});

describe("mempool.space : transactions", () => {
  const page = parseMempoolTxPage(txs, A, EXPLORER, "mempool.space");

  it("parse une page entière", () => {
    expect(page.items).toHaveLength(15);
    expect(page.nextCursor).toBe((txs as { txid: string }[]).at(-1)!.txid);
  });

  it("transaction entrante simple : montant, date UTC, lien explorateur", () => {
    const t = page.items[0];
    expect(t).toMatchObject({
      chain: "bitcoin",
      direction: "in",
      raw: "35000",
      decimals: 8,
      asset: "BTC",
      status: "confirmed",
      time: new Date(1795554512 * 1000).toISOString(),
    });
    expect(t.txid).toMatch(/^3aa5ea82d4/);
    expect(t.explorerUrl).toBe(`${EXPLORER}/tx/${t.txid}`);
    expect(t.counterparties.length).toBeGreaterThan(0);
    expect(t.counterparties).not.toContain(A);
  });

  it("n'écrase rien : toutes les entrées et sorties sont conservées (30 entrées / 8 sorties)", () => {
    const t = page.items[13];
    expect(t.btc!.inputs).toHaveLength(30);
    expect(t.btc!.outputs).toHaveLength(8);
    expect(t.raw).toBe("39015");
    expect(t.direction).toBe("in");
    // Les 30 entrées viennent de contreparties distinctes ou non : toutes listées (dédoublonnées)
    const uniqueInputs = new Set(t.btc!.inputs.map((i) => i.address).filter(Boolean));
    expect(t.counterparties).toHaveLength(uniqueInputs.size);
  });

  it("vue depuis une adresse en entrée : sortie, débit net frais inclus", () => {
    const raw = (txs as unknown[])[13];
    const tx = mempoolTxSchema.parse(raw);
    const sender = tx.vin[0].prevout!.scriptpubkey_address!;
    const t = parseMempoolTx(tx, sender, EXPLORER);
    const sent = tx.vin
      .filter((v) => v.prevout?.scriptpubkey_address === sender)
      .reduce((a, v) => a + BigInt(v.prevout!.value), BigInt(0));
    const back = tx.vout
      .filter((o) => o.scriptpubkey_address === sender)
      .reduce((a, o) => a + BigInt(o.value), BigInt(0));
    expect(t.direction).toBe("out");
    expect(t.raw).toBe((sent - back).toString());
    expect(t.counterparties).toContain(A);
    expect(t.counterparties).not.toContain(sender);
  });

  it("page suivante (/txs/chain/…)", () => {
    const p = parseMempoolTxPage(txsChain, A, EXPLORER, "mempool.space");
    expect(p.items).toHaveLength(5);
    expect(p.items.every((t) => t.status === "confirmed")).toBe(true);
  });
});

describe("heuristique des entrées communes (suggestion « probable »)", () => {
  const tx = mempoolTxSchema.parse((txs as unknown[])[13]);
  const sender = tx.vin[0].prevout!.scriptpubkey_address!;
  const t = parseMempoolTx(tx, sender, EXPLORER);

  it("propose les autres adresses en entrée, sans rien regrouper", () => {
    const r = commonInputSuggestions([t], sender);
    const coInputs = new Set(tx.vin.map((v) => v.prevout?.scriptpubkey_address).filter((a) => a && a !== sender));
    if (looksLikeCoinJoin(t)) {
      expect(r.suggestions).toHaveLength(0);
      expect(r.excludedCoinJoinTxids).toEqual([t.txid]);
    } else {
      expect(r.suggestions.map((s) => s.address).sort()).toEqual([...coInputs].sort());
      expect(r.suggestions.every((s) => s.txids[0] === t.txid)).toBe(true);
    }
  });

  it("aucune suggestion quand l'adresse n'est pas en entrée", () => {
    expect(commonInputSuggestions([t], A).suggestions).toHaveLength(0);
  });

  it("écarte une transaction de type CoinJoin (sorties de montants identiques)", () => {
    const io = (address: string, value: string) => ({ address, value, scriptType: "v0_p2wpkh" });
    const cj: Transfer = {
      ...t,
      txid: "cj",
      btc: {
        inputs: [io("x", "100"), io("y", "100"), io("z", "100")],
        outputs: [io("a", "90"), io("b", "90"), io("c", "90")],
        fee: "30",
      },
    };
    expect(looksLikeCoinJoin(cj)).toBe(true);
    const r = commonInputSuggestions([cj], "x");
    expect(r.suggestions).toHaveLength(0);
    expect(r.excludedCoinJoinTxids).toEqual(["cj"]);
  });
});

describe("MempoolProvider (avec un client HTTP simulé)", () => {
  it("fiche complète : solde, première et dernière activité si l'historique est court", async () => {
    const calls: string[] = [];
    const small = { ...address, chain_stats: { ...address.chain_stats, tx_count: 15 } };
    const http: HttpGetter = {
      async getJson(url) {
        calls.push(url);
        if (url.endsWith(`/address/${A}`)) return small;
        if (url.endsWith(`/address/${A}/txs`)) return txs;
        return [];
      },
    };
    const p = new MempoolProvider("https://mempool.space/api", EXPLORER);
    const s = await p.getAddressSummary(A, http);
    expect(s.lastSeen).toBe(new Date(1795554512 * 1000).toISOString());
    expect(s.firstSeen).toBe(new Date(1789643130 * 1000).toISOString());
    expect(s.firstSeenNote).toBeNull();
    expect(calls).toHaveLength(2);
  });

  it("historique long : la première activité n'est pas inventée", async () => {
    const http: HttpGetter = {
      async getJson(url) {
        if (url.endsWith(`/address/${A}`)) return address;
        if (url.endsWith(`/address/${A}/txs`)) return txs;
        return txsChain;
      },
    };
    const s = await new MempoolProvider("https://mempool.space/api", EXPLORER).getAddressSummary(A, http);
    expect(s.firstSeen).toBeNull();
    expect(s.firstSeenNote).toContain("130");
  });

  it("refuse un curseur forgé", async () => {
    const http: HttpGetter = { getJson: async () => [] };
    await expect(
      new MempoolProvider("https://mempool.space/api", EXPLORER).getTransfers(
        A,
        { asset: "native", cursor: "../../x" },
        http,
      ),
    ).rejects.toThrow("curseur");
  });
});
