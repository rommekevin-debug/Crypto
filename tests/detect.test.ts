import { describe, expect, it } from "vitest";
import { addressRef, detectAddress, toEip55 } from "@/lib/chains/detect";

describe("détection de la blockchain", () => {
  it.each([
    ["1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "bitcoin", "btc-p2pkh"],
    ["3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy", "bitcoin", "btc-p2sh"],
    ["bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq", "bitcoin", "btc-segwit-v0"],
    ["bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4", "bitcoin", "btc-segwit-v0"],
    ["bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3", "bitcoin", "btc-segwit-v0"],
    ["bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0", "bitcoin", "btc-taproot"],
    ["0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045", "ethereum", "evm"],
    ["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", "tron", "tron"],
  ])("%s → %s", (input, chain, kind) => {
    const r = detectAddress(input);
    expect(r).toMatchObject({ ok: true, chain, kind });
  });

  it("tolère les espaces autour et à l'intérieur (copier-coller)", () => {
    expect(detectAddress("  1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa \n")).toMatchObject({ ok: true });
    expect(detectAddress("bc1qar0s rrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toMatchObject({ ok: true });
  });

  it("normalise bech32 en minuscules (les majuscules seules sont valides)", () => {
    const r = detectAddress("BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4");
    expect(r).toEqual({
      ok: true,
      chain: "bitcoin",
      kind: "btc-segwit-v0",
      address: "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4",
    });
  });

  it("normalise les adresses 0x au format EIP-55", () => {
    const r = detectAddress("0xd8da6bf26964af9d7eed9e03e53415d37aa96045");
    expect(r).toMatchObject({ ok: true, address: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045" });
  });

  it.each([
    "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed",
    "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
    "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB",
    "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb",
  ])("EIP-55 : %s", (addr) => {
    expect(toEip55(addr.slice(2))).toBe(addr);
  });

  it.each([
    ["", "Saisissez une adresse."],
    ["bonjour", "Format d'adresse non reconnu"],
    ["1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb", "somme de contrôle"],
    ["bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5", "somme de contrôle"],
    ["bc1qW508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4", "mélange"],
    ["0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046", "somme de contrôle"],
    ["0x1234", "40 caractères"],
    ["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6u", "Tron invalide"],
    ["tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx", "réseau de test"],
    ["mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn", "réseau de test"],
  ])("refuse « %s »", (input, msg) => {
    const r = detectAddress(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });

  it("refuse une adresse v0 encodée en bech32m (BIP-350)", () => {
    expect(detectAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4".slice(0, -6) + "xxxxxx").ok).toBe(false);
  });
});

describe("Tron commençant par « TB1 »", () => {
  it("n'est pas confondue avec une adresse Bitcoin de test (cas réel de la liste OFAC)", () => {
    expect(detectAddress("TB1Bcv3x8mg7PVV4nVM48pgHJKcYboTypU")).toMatchObject({ ok: true, chain: "tron" });
    expect(detectAddress("TB1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KXPJZSX")).toMatchObject({ ok: false });
  });
});

describe("Litecoin et préfixe de réseau", () => {
  it("Litecoin : L…, M…, ltc1…", () => {
    const l = detectAddress("LYhttvnKawAv6RcHQ4eBkNtifuiEA99PFe");
    expect(l.ok && l.chain).toBe("litecoin");
    const s = detectAddress("ltc1q8ddf0v7yapj2d79t568c3706gy48murpkkv8hc");
    expect(s.ok && s.kind).toBe("ltc-segwit");
    expect(detectAddress("ltc1q8ddf0v7yapj2d79t568c3706gy48murpkkv8hd").ok).toBe(false);
  });
  it("préfixe « réseau: » pour les adresses 0x et les P2SH Litecoin", () => {
    const a = "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe";
    const b = detectAddress(`base:${a}`);
    expect(b.ok && b.chain).toBe("base");
    expect(detectAddress(`polygon:${a.toLowerCase()}`)).toMatchObject({ ok: true, chain: "polygon", address: a });
    expect(detectAddress(`tron:${a}`).ok).toBe(false);
    expect(detectAddress("litecoin:3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy")).toMatchObject({
      ok: true,
      chain: "litecoin",
      kind: "ltc-p2sh",
    });
    expect(addressRef("base", a)).toBe(`base:${a}`);
    expect(addressRef("ethereum", a)).toBe(a);
  });
});
