import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detectAddress, detectTxid } from "@/lib/chains/detect";
import { decodeCursor } from "@/lib/providers/ethereum/blockscout";
import {
  mergeSignatures,
  mintLabel,
  SOL_TOKENS,
  SolanaRpcProvider,
  solTxSchema,
  txMovements,
  txToTransfers,
  unwrapRpc,
} from "@/lib/providers/solana/rpc";
import type { HttpGetter } from "@/lib/providers/types";

const EXP = "https://explorer.solana.com";
const SIG = "4ngJuETAcyQBB1mR27bdo383DGmLtAocSZweqUbFLdZp4u2eK7hdsozgEfs3JnzCH5V3amyDGTrK1EQdpDQTBqdM";
const SENDER = "CgJbuxohymviWRP7NMyvwcdLXwT2BqM4YCvWLAwdMT6a";
const RECEIVER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const MINT = "8y56rbPD5EKt4oek8gZRCvcr9aGfCei58cz11g3Wpump";
/** Transaction réelle (données publiques) : envoi d'un jeton SPL, avec création du compte de jetons du destinataire. */
const raw = JSON.parse(readFileSync("tests/fixtures/solana/transaction.json", "utf8"));
const tx = solTxSchema.parse(raw.result);

describe("Solana : reconnaissance", () => {
  it("adresse Solana, y compris quand elle commence comme une adresse Bitcoin ou Tron", () => {
    expect(detectAddress(RECEIVER)).toMatchObject({ ok: true, chain: "solana", kind: "solana" });
    expect(detectAddress("11111111111111111111111111111111")).toMatchObject({ ok: true, chain: "solana" });
    expect(detectAddress(`solana:${RECEIVER}`)).toMatchObject({ ok: true, chain: "solana" });
  });

  it("les autres formats gardent la priorité", () => {
    expect(detectAddress("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa")).toMatchObject({ ok: true, chain: "bitcoin" });
    expect(detectAddress("TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81")).toMatchObject({ ok: true, chain: "tron" });
    expect(detectAddress("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")).toMatchObject({ ok: true, chain: "ethereum" });
    // Adresse Bitcoin avec une faute de frappe : toujours signalée comme telle (25 octets, pas 32).
    expect(detectAddress("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb").ok).toBe(false);
  });

  it("signature de transaction Solana", () => {
    expect(detectTxid(SIG)).toEqual({ ok: true, txid: SIG, candidates: ["solana"], monero: false });
    expect(detectTxid(`bitcoin:${SIG}`)).toMatchObject({ ok: false });
  });
});

describe("Solana : lecture d'une transaction", () => {
  it("côté destinataire : jeton reçu, contrepartie = expéditeur", () => {
    const rows = txToTransfers(tx, SIG, RECEIVER, "SPL", EXP);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      chain: "solana",
      direction: "in",
      contract: MINT,
      asset: mintLabel(MINT),
      raw: "14297453651391",
      decimals: 6,
      counterparties: [SENDER],
      status: "confirmed",
      explorerUrl: `${EXP}/tx/${SIG}`,
    });
  });

  it("côté expéditeur : jeton envoyé ; filtre SOL : frais seuls exclus", () => {
    expect(txToTransfers(tx, SIG, SENDER, MINT, EXP)[0]).toMatchObject({
      direction: "out",
      counterparties: [RECEIVER],
    });
    // L'expéditeur paie la création du compte de jetons (dépôt en SOL) : c'est un mouvement réel, frais exclus.
    const sol = txToTransfers(tx, SIG, SENDER, "native", EXP);
    expect(sol.every((r) => r.asset === "SOL" && r.direction === "out")).toBe(true);
  });

  it("mouvements lus dans les instructions : propriétaires des comptes de jetons", () => {
    const { movements } = txMovements(tx);
    expect(movements).toContainEqual(
      expect.objectContaining({ from: SENDER, to: RECEIVER, contract: MINT, raw: "14297453651391", decimals: 6 }),
    );
  });

  it("libellés des jetons connus", () => {
    expect(mintLabel(SOL_TOKENS.USDC.mint)).toBe("USDC");
    expect(mintLabel(MINT)).toBe("jeton 8y56…pump");
  });

  it("erreur JSON-RPC : message lisible", () => {
    expect(() =>
      unwrapRpc({ jsonrpc: "2.0", id: 1, error: { code: 429, message: "Too many requests" } }, "Solana"),
    ).toThrow(/limite de requêtes de la source atteinte/);
  });
});

describe("Solana : pagination fusionnée", () => {
  const s = (sig: string, slot: number, source: number) => ({ signature: sig, slot, blockTime: slot, source });
  it("une seule source : tout est pris, curseur sur la dernière signature", () => {
    const r = mergeSignatures([[s("a", 10, 0), s("b", 9, 0)]], [null], 2, 20);
    expect(r.sigs.map((x) => x.signature)).toEqual(["a", "b"]);
    expect(r.next).toEqual(["b"]);
    expect(r.done).toEqual([false]);
  });

  it("deux sources : rien n'est pris sous la fin de page la plus récente", () => {
    const r = mergeSignatures(
      [
        [s("a", 10, 0), s("b", 5, 0)],
        [s("c", 8, 1), s("d", 7, 1)],
      ],
      [null, null],
      2,
      20,
    );
    expect(r.sigs.map((x) => x.signature)).toEqual(["a", "c", "d"]);
    expect(r.next).toEqual(["a", "d"]);
  });

  it("source épuisée et doublons", () => {
    const r = mergeSignatures([[s("a", 10, 0)], [s("a", 10, 1)]], [null, null], 2, 20);
    expect(r.sigs).toHaveLength(1);
    expect(r.done).toEqual([true, true]);
  });
});

function fakeHttp(handler: (body: { method: string; params: unknown[] }) => unknown) {
  const calls: { url: string; body: { method: string; params: unknown[] } }[] = [];
  const http: HttpGetter = {
    async getJson(url, opts) {
      const body = opts.body as { method: string; params: unknown[] };
      calls.push({ url, body });
      return { jsonrpc: "2.0", id: 1, result: handler(body) };
    },
  };
  return { http, calls };
}

const provider = () => new SolanaRpcProvider("https://api.mainnet-beta.solana.com", EXP, "Nœud public Solana");
const tokenAcc = (pubkey: string, mint: string, amount: string, state = "initialized") => ({
  pubkey,
  account: { data: { parsed: { info: { mint, owner: RECEIVER, state, tokenAmount: { amount, decimals: 6 } } } } },
});

describe("Solana : fournisseur", () => {
  it("fiche : soldes SOL et USDC, gel lu dans le compte de jetons, adresse jamais dans l'URL", async () => {
    const { http, calls } = fakeHttp((b) => {
      if (b.method === "getBalance") return { value: 2_500_000_000 };
      if (b.method === "getTokenAccountsByOwner") {
        const mint = (b.params[1] as { mint: string }).mint;
        return { value: mint === SOL_TOKENS.USDC.mint ? [tokenAcc("Acc1", mint, "5000000", "frozen")] : [] };
      }
      if (b.method === "getAccountInfo")
        return { value: { executable: false, owner: "11111111111111111111111111111111", data: ["", "base64"] } };
      if (b.method === "getSignaturesForAddress") return [{ signature: SIG, slot: 1, blockTime: 1764446400 }];
      return null;
    });
    const s = await provider().getAddressSummary(RECEIVER, http);
    expect(s.balances).toEqual([
      { asset: "SOL", contract: null, raw: "2500000000", decimals: 9 },
      { asset: "USDT", contract: SOL_TOKENS.USDT.mint, raw: "0", decimals: 6 },
      { asset: "USDC", contract: SOL_TOKENS.USDC.mint, raw: "5000000", decimals: 6 },
    ]);
    expect(s).toMatchObject({
      firstSeen: "2025-11-29T20:00:00.000Z",
      lastSeen: "2025-11-29T20:00:00.000Z",
      txCount: 1,
      isContract: false,
    });
    expect(calls.every((c) => !c.url.includes(RECEIVER))).toBe(true);
  });

  it("historique d'un jeton : lu sur le compte de jetons, détail par transaction", async () => {
    const { http, calls } = fakeHttp((b) => {
      if (b.method === "getTokenAccountsByOwner") return { value: [tokenAcc("Acc1", MINT, "1")] };
      if (b.method === "getSignaturesForAddress") return [{ signature: SIG, slot: tx.slot, blockTime: tx.blockTime }];
      if (b.method === "getTransaction") return raw.result;
      return null;
    });
    // Actif « tous les jetons » : portefeuille + comptes de jetons.
    const p = await provider().getTransfers(RECEIVER, { asset: "SPL", cursor: null }, http);
    expect(p.items).toHaveLength(1);
    expect(p.items[0]).toMatchObject({ direction: "in", raw: "14297453651391" });
    expect(p.nextCursor).toBeNull();
    expect(calls.filter((c) => c.body.method === "getTransaction")).toHaveLength(1);
  });

  it("page complète : curseur vers la suite", async () => {
    const sigs = Array.from({ length: 15 }, (_, i) => ({ signature: `s${i}`, slot: 100 - i, blockTime: 1764446400 }));
    const { http } = fakeHttp((b) =>
      b.method === "getSignaturesForAddress" ? sigs : b.method === "getTransaction" ? raw.result : null,
    );
    const p = await provider().getTransfers(RECEIVER, { asset: "native", cursor: null }, http);
    expect(decodeCursor(p.nextCursor!)).toEqual({ sa: "s14" });
  });

  it("transaction par signature", async () => {
    const { http } = fakeHttp((b) => (b.method === "getTransaction" ? raw.result : null));
    const t = await provider().getTransaction(SIG, http);
    expect(t).toMatchObject({
      chain: "solana",
      status: "confirmed",
      fee: { asset: "SOL", decimals: 9 },
      explorerUrl: `${EXP}/tx/${SIG}`,
    });
    const { http: none } = fakeHttp(() => null);
    expect(await provider().getTransaction(SIG, none)).toBeNull();
  });
});
