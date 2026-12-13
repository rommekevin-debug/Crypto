import { describe, expect, it } from "vitest";
import { addressFromQr } from "@/lib/chains/qr";

const BTC = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const ETH = "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe";
const TRX = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

describe("lecture d'un QR code de paiement", () => {
  it("adresse seule, y compris en majuscules", () => {
    expect(addressFromQr(BTC)).toBe(BTC);
    expect(addressFromQr(BTC.toUpperCase())).toBe(BTC);
    expect(addressFromQr(`  ${TRX}\n`)).toBe(TRX);
  });
  it("BIP21 avec montant et libellé", () => {
    expect(addressFromQr(`bitcoin:${BTC}?amount=0.01&label=Test`)).toBe(BTC);
    expect(addressFromQr(`BITCOIN:${BTC.toUpperCase()}?AMOUNT=0.01`)).toBe(BTC);
    expect(addressFromQr(`tron:${TRX}?amount=10`)).toBe(TRX);
  });
  it("EIP-681 : paiement simple et transfert de jeton (destinataire retenu)", () => {
    expect(addressFromQr(`ethereum:${ETH}@1?value=1e18`)?.toLowerCase()).toBe(ETH.toLowerCase());
    const token = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
    expect(addressFromQr(`ethereum:${token}@1/transfer?address=${ETH}&uint256=1000000`)?.toLowerCase()).toBe(
      ETH.toLowerCase(),
    );
  });
  it("identifiant de transaction", () => {
    const tx = "a".repeat(64);
    expect(addressFromQr(tx)).toBe(tx);
  });
  it("contenu sans adresse", () => {
    expect(addressFromQr("https://exemple.org/page")).toBeNull();
    expect(addressFromQr("bonjour")).toBeNull();
    expect(addressFromQr("")).toBeNull();
  });
});
