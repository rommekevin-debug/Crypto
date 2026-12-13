import { readFileSync } from "node:fs";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { describe, expect, it } from "vitest";
import { classify } from "@/app/recherche/search-form";
import { detectAddress, detectTxid, MONERO_MESSAGE } from "@/lib/chains/detect";
import { decodeMoneroBase58, detectMonero, encodeMoneroBase58 } from "@/lib/chains/monero";
import { addressFromQr } from "@/lib/chains/qr";
import { getMoneroTransaction } from "@/lib/providers/monero";
import type { HttpGetter } from "@/lib/providers/types";

/** Adresse publique du fonds général du projet Monero (réseau principal). */
const GENERAL_FUND = "44AFFq5kSiGBoZ4NMDwYtN18obc8AemS33DBLWs3H7otXft3XjrpDtQGv7SqSsaBYBb98uNbr2VBBEt7f2wfn3RVGQBEP3A";

/** Construit une adresse Monero valide pour un préfixe réseau donné (clés fictives). */
function build(prefix: number, extra = 0): string {
  const body = new Uint8Array(1 + 64 + extra);
  body[0] = prefix;
  for (let i = 1; i < body.length; i++) body[i] = (i * 37) & 0xff;
  const full = new Uint8Array(body.length + 4);
  full.set(body);
  full.set(keccak_256(body).slice(0, 4), body.length);
  return encodeMoneroBase58(full);
}

describe("adresses Monero", () => {
  it("reconnaît une adresse principale réelle, somme de contrôle comprise", () => {
    expect(detectMonero(GENERAL_FUND)).toEqual({ ok: true, address: GENERAL_FUND, kind: "standard" });
  });

  it("reconnaît une sous-adresse (8…) et une adresse intégrée (106 caractères)", () => {
    const sub = build(42);
    expect(sub).toHaveLength(95);
    expect(sub[0]).toBe("8");
    expect(detectMonero(sub)).toMatchObject({ ok: true, kind: "subaddress" });
    const integrated = build(19, 8);
    expect(integrated).toHaveLength(106);
    expect(detectMonero(integrated)).toMatchObject({ ok: true, kind: "integrated" });
  });

  it("encodage et décodage base58 Monero sont réciproques", () => {
    const bytes = decodeMoneroBase58(GENERAL_FUND);
    expect(bytes).not.toBeNull();
    expect(encodeMoneroBase58(bytes!)).toBe(GENERAL_FUND);
  });

  it("refuse une faute de frappe (somme de contrôle)", () => {
    const typo = GENERAL_FUND.slice(0, 40) + (GENERAL_FUND[40] === "a" ? "b" : "a") + GENERAL_FUND.slice(41);
    const r = detectMonero(typo);
    expect(r?.ok).toBe(false);
    expect(r && !r.ok && r.error).toMatch(/somme de contrôle/);
  });

  it("signale une adresse de réseau de test", () => {
    const r = detectMonero(build(53));
    expect(r && !r.ok && r.error).toMatch(/réseau de test Monero/);
  });

  it("ignore ce qui n'a pas l'allure d'une adresse Monero", () => {
    expect(detectMonero("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toBeNull();
    expect(detectMonero("0x" + "a".repeat(40))).toBeNull();
  });

  it("accepte l'URI de paiement monero: (QR code)", () => {
    expect(detectMonero(`monero:${GENERAL_FUND}?tx_amount=1.5`)).toMatchObject({ ok: true, address: GENERAL_FUND });
    expect(addressFromQr(`monero:${GENERAL_FUND}?tx_amount=1.5&recipient_name=X`)).toBe(GENERAL_FUND);
  });

  it("n'ouvre pas de fiche d'adresse classique, mais la recherche propose la fiche Monero", () => {
    expect(detectAddress(GENERAL_FUND)).toEqual({ ok: false, error: MONERO_MESSAGE });
    const c = classify(GENERAL_FUND);
    expect(c.kind).toBe("monero");
    expect(c.kind === "monero" && c.href).toBe(`/adresse#${GENERAL_FUND}`);
    expect(c.kind === "monero" && c.label).toMatch(/non traçable/);
  });
});

describe("transactions Monero", () => {
  const TXID = "ea7b0354a45be72a7cf332e8c94b9a75f57f3a6bad4d0bb40c66c6024cd595e3";

  it("un txid de 64 caractères est aussi cherché sur Monero ; préfixe monero: accepté", () => {
    expect(detectTxid(TXID)).toEqual({
      ok: true,
      txid: TXID,
      candidates: ["bitcoin", "tron", "litecoin", "xrp", "ton", "dogecoin", "bitcoincash", "zcash"],
      monero: true,
    });
    expect(detectTxid(`monero:${TXID.toUpperCase()}`)).toEqual({ ok: true, txid: TXID, candidates: [], monero: true });
    expect(detectTxid(`0x${TXID}`)).toMatchObject({ ok: true, monero: false });
  });

  const http = (body: unknown): HttpGetter & { urls: string[] } => {
    const urls: string[] = [];
    return {
      urls,
      async getJson(url) {
        urls.push(url);
        return body;
      },
    };
  };

  it("lit les données publiques d'une transaction (xmrchain.net)", async () => {
    const fixture = JSON.parse(readFileSync("tests/fixtures/xmrchain/tx.json", "utf8"));
    const h = http(fixture);
    const tx = await getMoneroTransaction(TXID, h);
    expect(h.urls).toEqual([`https://xmrchain.net/api/transaction/${TXID}`]);
    expect(tx).toEqual({
      txid: TXID,
      blockHeight: 3823333,
      confirmations: 1,
      time: "2026-12-08T10:07:06.000Z",
      feeRaw: "44380000",
      inputs: 2,
      outputs: 2,
      ringSize: 16,
      coinbase: false,
      explorerUrl: `https://xmrchain.net/tx/${TXID}`,
    });
  });

  it("transaction inconnue : null ; réponse inattendue : erreur en français", async () => {
    expect(await getMoneroTransaction(TXID, http({ status: "fail", data: { title: "Cant find tx hash" } }))).toBeNull();
    await expect(getMoneroTransaction(TXID, http({ status: "success", data: {} }))).rejects.toThrow(/xmrchain\.net/);
  });
});
