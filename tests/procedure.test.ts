import { describe, expect, it } from "vitest";
import { pvText } from "@/lib/procedure/doc";
import { buildOdt } from "@/lib/procedure/odt";
import { buildPvPdf } from "@/lib/procedure/pdf";
import {
  buildPv,
  EMPTY_AFFAIRE,
  EMPTY_SPECIFIC,
  MISSION_ITEMS,
  type PvInput,
  type TemplateId,
  TEMPLATES,
} from "@/lib/procedure/templates";
import { crc32 } from "@/lib/procedure/zip";

const input = (mode: PvInput["mode"]): PvInput => ({
  mode,
  identity: {
    compagnie: "Compagnie Alpha",
    codeUnite: "77777",
    opj: "l'adjudant TEST Jean",
    residence: "VILLEBLEUE",
    courriel: "opj@example.org",
  },
  affaire: {
    ...EMPTY_AFFAIRE,
    delegation: "99/9/9",
    delegationDate: "02/02/2026",
    tribunal: "VILLEROUGE",
    contre: "Paul EXEMPLE",
    pour: "Escroquerie",
    dossierJustice: "JI-42",
    parquet: "P-1",
  },
  specific: {
    ...EMPTY_SPECIFIC,
    numPv: "00042",
    plateforme: "Binance",
    requerons: "Société BINANCE FRANCE SAS",
    envoi: "Envoi : portail",
    fichier: "retour.xlsx",
    ordonnanceDate: "01/03/2026",
    montants: { "tron:TB1": "5 000 USDT" },
  },
  targets: [{ chain: "tron", address: "TB1", label: null }],
  flows: [
    {
      chain: "tron",
      from: "TA1",
      to: "TB1",
      txid: "ab".repeat(32),
      time: "2026-11-02T10:00:00.000Z",
      raw: "5000000000",
      decimals: 6,
      asset: "USDT",
    },
    {
      chain: "tron",
      from: "TB1",
      to: "TC1",
      txid: "cd".repeat(32),
      time: "2026-11-03T11:30:00.000Z",
      raw: "4990000000",
      decimals: 6,
      asset: "USDT",
    },
  ],
  mission: [...MISSION_ITEMS],
  now: new Date("2026-12-04T10:00:00Z"),
});
const IDS = Object.keys(TEMPLATES) as TemplateId[];
const SECRETS = [
  "Compagnie Alpha",
  "77777",
  "TEST Jean",
  "VILLEBLEUE",
  "opj@example.org",
  "99/9/9",
  "VILLEROUGE",
  "Paul EXEMPLE",
  "Escroquerie",
  "JI-42",
  "00042",
  "TB1",
  "BINANCE",
  "retour.xlsx",
  "5 000",
];

describe("trames de PV", () => {
  it.each(IDS)("%s vierge : aucune valeur du dossier ni exemple", (id) => {
    const t = pvText(buildPv(id, input("vierge")));
    for (const s of [...SECRETS, "LILLE", "24/126/2", "Trafic", "XXXXX"]) expect(t).not.toContain(s);
    expect(t).toContain(TEMPLATES[id].title);
    expect(t).toContain("Vu les articles 16 à 19 et 151 à 154-2");
  });

  it.each(IDS)("%s pré-remplie : reprend le cadre et l'enquêteur", (id) => {
    const t = pvText(buildPv(id, input("prerempli")));
    for (const s of ["TEST Jean", "VILLEBLEUE", "99/9/9", "Paul EXEMPLE", "JI-42", "00042"]) expect(t).toContain(s);
  });

  it.each(IDS)("%s pré-remplie sans date connue (rendu serveur) : pointillés, jamais une date figée", (id) => {
    const d = buildPv(id, { ...input("prerempli"), now: null });
    const t = pvText(d);
    expect(t).not.toContain("décembre 2026");
    expect(t).not.toContain("04/12/2026");
    expect(d.header.annee).toBe("");
    expect(t).toContain("TEST Jean");
  });

  it("réquisition : article, personne requise, mission et adresses visées", () => {
    const t = pvText(buildPv("requisition", input("prerempli")));
    expect(t).toContain("article 99-3 du code de procédure pénale");
    expect(t).toContain("Société BINANCE FRANCE SAS");
    expect(t).toContain("logs adresses IP (sans port source)");
    expect(t).toContain("TB1 (adresse Tron) – 5 000 USDT");
    expect(t).toContain("434-7-2");
  });

  it("investigations : flux entrants et sortants de l'adresse étudiée", () => {
    const t = pvText(buildPv("investigations", input("prerempli"))).replace(/[\u00a0\u202f]/g, " ");
    expect(t).toContain("1 dépôt(s) reçu(s) sur l'adresse de dépôt TB1");
    expect(t).toContain("5 000 USDT depuis TA1");
    expect(t).toContain("4 990 USDT vers TC1");
    expect(t).toMatch(/investigations complémentaires :\n- TC1/);
  });

  it("transfert : bons articles, tableau par saisie, frais", () => {
    const t = pvText(buildPv("transfert", input("prerempli")));
    expect(t).toContain("Vu l'article 131-21 du Code Pénal");
    expect(t).toContain("Saisie N°1");
    expect(t).not.toContain("Saisie N°2");
    expect(t).toContain("crypto.agrasc@agrasc.gouv.fr");
    expect(pvText(buildPv("transfert", input("vierge")))).toContain("Saisie N°2");
  });

  it("motivation : demande d'autorisation (706-153) et portefeuille", () => {
    const t = pvText(buildPv("motivation", input("prerempli")));
    expect(t).toContain("article 706-153");
    expect(t).toContain("TB1 (adresse Tron) – 5 000 USDT");
    expect(t).toContain("faits de escroquerie");
  });
});

describe("export OpenDocument", () => {
  it("archive ZIP valide, « mimetype » en premier et non compressé", () => {
    const z = buildOdt(buildPv("requisition", input("prerempli")));
    const v = new DataView(z.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint16(8, true)).toBe(0);
    const nameLen = v.getUint16(26, true);
    const name = new TextDecoder().decode(z.subarray(30, 30 + nameLen));
    expect(name).toBe("mimetype");
    const size = v.getUint32(18, true);
    const data = z.subarray(30 + nameLen, 30 + nameLen + size);
    expect(new TextDecoder().decode(data)).toBe("application/vnd.oasis.opendocument.text");
    expect(v.getUint32(14, true)).toBe(crc32(data));
    // Fin de l'archive : 5 fichiers.
    const end = new DataView(z.buffer, z.length - 22);
    expect(end.getUint32(0, true)).toBe(0x06054b50);
    expect(end.getUint16(10, true)).toBe(5);
  });

  it("contenu XML échappé", () => {
    const i = input("prerempli");
    i.affaire.contre = "A & B <C>";
    const txt = new TextDecoder().decode(buildOdt(buildPv("requisition", i)));
    expect(txt).toContain("A &amp; B &lt;C&gt;");
    expect(txt).not.toContain("A & B <C>");
  });

  it("CRC32 de référence", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("PDF produit pour chaque trame", () => {
    for (const id of IDS) {
      const pdf = buildPvPdf(buildPv(id, input("prerempli")), new Date("2026-12-04T10:00:00Z"));
      expect(new TextDecoder().decode(pdf.subarray(0, 5))).toBe("%PDF-");
    }
  });
});
