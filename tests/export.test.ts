import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTransfersCsv, csvCell } from "@/lib/export/csv";
import { buildReport } from "@/lib/export/report";
import { NOTICE, type Project, projectSchema } from "@/lib/local/model";
import { textWidth, toWinAnsi, wrapText } from "@/lib/pdf/writer";

const T0 = "2026-11-02T10:00:00.000Z";
const BTC = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const TRON_A = "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81";
const TRON_B = "TJCVx7Lmm7wvfD7cTA1q4ZaYpdUXnmbW3e";

function project(): Project {
  return projectSchema.parse({
    id: "11111111-1111-4111-8111-111111111111",
    kind: "dossier",
    procedureNumber: "2026/0042",
    title: "Escroquerie aux faux placements — Mme Dupont",
    createdAt: T0,
    updatedAt: T0,
    addresses: [
      {
        chain: "tron",
        address: TRON_A,
        firstConsultedAt: T0,
        lastConsultedAt: T0,
        consultations: 2,
        note: "adresse fournie par la victime",
        labels: [
          {
            id: "22222222-2222-4222-8222-222222222222",
            label: "Wallet escroc « Invest »",
            category: "suspect",
            certainty: "probable",
            basis: "PV 12",
            fromSource: null,
            at: T0,
          },
        ],
      },
    ],
    journal: [
      {
        type: "signed",
        record: {
          v: 1,
          id: "33333333-3333-4333-8333-333333333333",
          action: "consultation",
          at: T0,
          chain: "tron",
          address: TRON_A,
          source: "TronGrid",
          requestUrl: "https://api.trongrid.io/v1/accounts/x",
          httpStatus: 200,
          sha256: "a".repeat(64),
          fetchedAt: null,
          fromCache: false,
          sig: "b".repeat(64),
        },
      },
    ],
    flows: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        kind: "transaction",
        chain: "tron",
        from: TRON_B,
        to: TRON_A,
        txid: "c".repeat(64),
        asset: "USDT",
        raw: "1500000000",
        decimals: 6,
        time: T0,
        explorerUrl: "https://tronscan.org/#/transaction/" + "c".repeat(64),
        certainty: "etabli",
        note: "versement victime",
        addedAt: T0,
      },
      {
        id: "55555555-5555-4555-8555-555555555555",
        kind: "lien",
        chain: "tron",
        from: TRON_A,
        to: TRON_B,
        txid: null,
        asset: null,
        raw: null,
        decimals: null,
        time: null,
        explorerUrl: null,
        certainty: "hypothese",
        note: "même personne ?",
        addedAt: T0,
      },
    ],
    seen: [
      {
        chain: "tron",
        viewed: TRON_A,
        txid: "c".repeat(64),
        time: T0,
        blockHeight: 123,
        status: "confirmed",
        direction: "in",
        asset: "USDT",
        contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
        raw: "1500000000",
        decimals: 6,
        counterparties: [TRON_B],
        counterpartyCount: 1,
        fee: null,
        explorerUrl: "https://tronscan.org/#/transaction/" + "c".repeat(64),
        firstSeenAt: T0,
      },
      {
        chain: "bitcoin",
        viewed: BTC,
        txid: "d".repeat(64),
        time: T0,
        blockHeight: 900000,
        status: "confirmed",
        direction: "out",
        asset: "BTC",
        contract: null,
        raw: "12345",
        decimals: 8,
        counterparties: ['=HYPERLINK("x")'],
        counterpartyCount: 3,
        fee: "141",
        explorerUrl: "https://mempool.space/tx/" + "d".repeat(64),
        firstSeenAt: T0,
      },
    ],
  });
}

describe("export CSV", () => {
  it("protège les cellules (guillemets, point-virgule, formules)", () => {
    expect(csvCell("abc")).toBe("abc");
    expect(csvCell('a;"b"')).toBe('"a;""b"""');
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell(null)).toBe("");
  });

  it("transactions parcourues : BOM, séparateur, montants exacts, graphe, mention", () => {
    const csv = buildTransfersCsv(project());
    expect(csv.startsWith("﻿Blockchain;Adresse consultée;Date (UTC)")).toBe(true);
    const lines = csv.split("\r\n");
    const tron = lines.find((l) => l.startsWith("Tron;"))!;
    expect(tron).toContain(";1500;1500000000;6;");
    expect(tron).toContain(";Établi;");
    const btc = lines.find((l) => l.startsWith("Bitcoin;"))!;
    expect(btc).toContain(";0,00012345;12345;8;");
    expect(btc).toContain(";0,00000141;");
    expect(btc).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(NOTICE);
  });
});

describe("générateur PDF", () => {
  it("encode le français en WinAnsi et mesure le texte", () => {
    expect(toWinAnsi("é€œ«»")).toBe("\xe9\x80\x9c\xab\xbb");
    expect(toWinAnsi("→✓中")).toBe("->v?");
    expect(textWidth("ABC", 10)).toBeCloseTo(((667 + 667 + 722) * 10) / 1000);
    for (const l of wrapText(`${"x".repeat(200)} fin`, 100, 8)) expect(textWidth(l, 8)).toBeLessThanOrEqual(100);
  });

  it("rapport : déterministe, structure valide, mention en pied de chaque page", () => {
    const input = {
      project: project(),
      publicLabels: {
        [`tron:${TRON_B}`]: [
          {
            label: "OFAC — ENTITÉ X",
            category: "sanction" as const,
            source: "OFAC SDN",
            sourceRef: "uid 1",
            licence: "domaine public",
            certainty: "etabli" as const,
            provenanceVerified: true,
            publishedAt: "2026-11-01",
          },
        ],
      },
      generatedAt: new Date(T0),
    };
    const a = buildReport(input);
    const b = buildReport(input);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const text = Buffer.from(a).toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    // Table des références croisées : chaque décalage pointe sur l'objet annoncé.
    const xref = Number(/startxref\n(\d+)/.exec(text)![1]);
    const offsets = text
      .slice(xref)
      .split("\n")
      .slice(3)
      .filter((l) => /^\d{10} 00000 n/.test(l))
      .map((l) => Number(l.slice(0, 10)));
    offsets.forEach((o, i) => expect(text.slice(o, o + 12)).toMatch(new RegExp(`^${i + 1} 0 obj`)));

    const dir = mkdtempSync(join(tmpdir(), "rapport-"));
    const file = join(dir, "r.pdf");
    writeFileSync(file, a);
    if (!existsSync("/usr/bin/pdftotext")) return;
    const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [file]).toString())![1]);
    const out = execFileSync("pdftotext", ["-layout", file, "-"]).toString();
    expect(out).toContain("Rapport d'analyse de flux de crypto-actifs");
    expect(out).toContain("Escroquerie aux faux placements — Mme Dupont");
    expect(out).toContain("Wallet escroc « Invest »");
    expect(out).toContain("SANCTION");
    expect(out).toMatch(/1\s500 USDT/);
    const perPage = out.split("\f").filter((t) => t.trim());
    expect(perPage).toHaveLength(pages);
    for (const [i, pg] of perPage.entries()) {
      expect(pg.replace(/\s+/g, " ")).toContain("Document d'aide à l'analyse établi à partir de sources ouvertes.");
      expect(pg).toContain(`Page ${i + 1} / ${pages}`);
    }
  });
});
