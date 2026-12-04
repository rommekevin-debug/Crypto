import { describe, expect, it } from "vitest";
import { addressesFromText } from "@/lib/chains/text-extract";

const TRX = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const BTC1 = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
const BECH = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const ETH = "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe";

describe("adresses retrouvées dans un texte lu sur une image", () => {
  it("adresses exactes dans du texte", () => {
    const r = addressesFromText(`Envoyer à : ${TRX}\nMontant 500 USDT\nFrais 1 TRX`);
    expect(r).toEqual([{ chain: "tron", address: TRX, verified: true, corrected: false }]);
  });

  it("adresse coupée en fin de ligne", () => {
    const r = addressesFromText(`Destinataire\n${BECH.slice(0, 22)}\n${BECH.slice(22)}\nConfirmé`);
    expect(r.map((x) => x.address)).toEqual([BECH]);
  });

  it("confusions corrigées seulement si la somme de contrôle le confirme", () => {
    // « o » lu « 0 », « 1 » lu « l » : impossible en base58, corrigé et vérifié.
    const misread = TRX.replace("q8ZY", "q8ZY").replace("ot", "0t");
    const r = addressesFromText(misread);
    expect(r[0]).toMatchObject({ address: TRX, corrected: true, verified: true });
    const r2 = addressesFromText(BTC1.replace("1A1z", "lA1z"));
    expect(r2[0]?.address).toBe(BTC1);
    // Un caractère valide mais faux (« 5 » lu « S ») : retrouvé par essai contrôlé.
    const r3 = addressesFromText(BTC1.replace("P5QG", "PSQG"));
    expect(r3[0]?.address).toBe(BTC1);
  });

  it("bech32 en majuscules ou avec un « o » au lieu de « 0 »", () => {
    expect(addressesFromText(BECH.toUpperCase())[0]?.address).toBe(BECH);
    expect(addressesFromText(BECH.replace("ar0", "aro"))[0]?.address).toBe(BECH);
  });

  it("0x : casse de contrôle juste = vérifiée ; tout en minuscules = à vérifier", () => {
    expect(addressesFromText(`To ${ETH}`)[0]).toMatchObject({ verified: true });
    const low = addressesFromText(`To ${ETH.toLowerCase()}`)[0];
    expect(low?.verified).toBe(false);
    expect(addressesFromText(ETH.replace("0xde0", "0xdeO"))[0]?.address.toLowerCase()).toBe(ETH.toLowerCase());
  });

  it("aucune adresse inventée", () => {
    expect(addressesFromText("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6x")).toEqual([]);
    expect(addressesFromText("Bonjour, votre code est 123456. Merci.")).toEqual([]);
    expect(addressesFromText("")).toEqual([]);
  });

  it("plusieurs adresses, sans doublon", () => {
    const r = addressesFromText(`De ${TRX}\nVers ${BTC1}\nRappel ${TRX}`);
    expect(r.map((x) => x.address)).toEqual([TRX, BTC1]);
  });
});

describe("addressesFromText : lectures réelles de tesseract", () => {
  it("bc1 lu « bcl », q lu g, l lu 1 et | sur deux lignes", () => {
    const r = addressesFromText("Adresse du destinataire\nbclgarOsrrr7xfkvy51643|\nydnw9re59gtzzwf5mdq\nMontant : 0,25 BTC");
    expect(r.map((a) => a.address)).toEqual(["bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"]);
    expect(r[0].corrected).toBe(true);
  });
  it("TRON : casse fausse et caractères doublés (Xx, lL)", () => {
    const r = addressesFromText("Adresse TRON :\nTR7NHQjeKQXxGTCi8q8ZY4plL8otSzgjLj6t");
    expect(r.map((a) => a.address)).toEqual(["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"]);
  });
});

describe("addressesFromText : lecture après agrandissement", () => {
  it("caractère doublé (qg), espace parasite et crochet en fin de ligne", () => {
    const r = addressesFromText("bclqgarOsrrr7xfkvy5164 3]\nydnw9re59gtzzwf5mdq");
    expect(r.map((a) => a.address)).toEqual(["bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"]);
  });
});

describe("addressesFromText : photo d'un papier", () => {
  it("casse et j lu i (seuil local, mise en page automatique)", () => {
    expect(addressesFromText("sur I'adresse suivante :\nTR7NHQjeKQxGTCi8q8ZY4pL8otSzgjLi6t\nle 12 novembre").map((a) => a.address)).toEqual(["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"]);
  });
  it("zone encadrée, une erreur", () => {
    expect(addressesFromText("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgiLj6t").map((a) => a.address)).toEqual(["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"]);
  });
});
