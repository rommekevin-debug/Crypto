import { A4, PdfDoc, textWidth as textW, wrapText } from "@/lib/pdf/writer";
import type { Block, PvDoc } from "./doc";

/** Rendu PDF d'un PV (impression, ou version vierge à remplir à la main). */

/** Mise en page des trames : marges 1,2 cm (gauche/droite), 1 cm en haut, cartouche de 18,6 cm. */
const CM = 72 / 2.54;
const M = 1.2 * CM;
const TOP = 1 * CM;
const W = A4.w - 2 * M;
const BOTTOM = A4.h - 1.8 * CM;
const SIZE = 10;
const LH = 13.2;
const BLACK = [0, 0, 0] as const;

export function buildPvPdf(d: PvDoc, createdAt: Date): Uint8Array {
  const doc = new PdfDoc({ title: d.header.title, createdAt });
  let y = TOP;
  doc.addPage();
  const h = d.header;
  /** Pages suivantes : bandeau « PV n° | Pièce n° | Feuillet n° » souligné, comme les trames. */
  const BAND = [
    [0.041, 4.622],
    [4.622, 13.383],
    [13.383, 18.56],
  ] as const;
  const need = (hh: number) => {
    if (y + hh > BOTTOM) {
      doc.addPage();
      const by = TOP;
      centered(doc, X(BAND[0][0]), X(BAND[0][1]), by, `PV n° ${h.numPv}`, 10);
      centered(doc, X(BAND[1][0]), X(BAND[1][1]), by, `Pièce n° ${h.piece}`, 10);
      doc.line(X(0.041), by + 13, X(18.56), by + 13, { width: 0.5 });
      y = by + 13 + 0.3 * CM;
    }
  };
  const para = (
    s: string,
    o: { bold?: boolean; x?: number; w?: number; align?: "right" | "center"; size?: number } = {},
  ) => {
    const size = o.size ?? SIZE;
    const x = o.x ?? M;
    const w = o.w ?? W;
    for (const line of wrapText(s, w, size, o.bold)) {
      need(LH);
      const lw = line ? textW(line, size, o.bold) : 0;
      const lx = o.align === "right" ? x + w - lw : o.align === "center" ? x + (w - lw) / 2 : x;
      doc.text(lx, y, line, { size, bold: o.bold });
      y += (LH * size) / SIZE;
    }
  };

  // Cartouche, reproduit d'après les trames (positions des colonnes en cm depuis la marge gauche).
  const X = (cm: number) => M + cm * CM;
  const RH = 0.46 * CM; // hauteur d'une ligne du cartouche
  const y0 = y;
  const yRow = (k: number) => y0 + k * RH; // haut de la ligne k (0 à 7)
  const line = (x1: number, y1: number, x2: number, y2: number) => doc.line(x1, y1, x2, y2, { width: 0.5 });
  // Bloc gauche : bandeau grisé « GENDARMERIE NATIONALE », compagnie, cadre fermé en bas.
  doc.rect(X(0.035), yRow(0), X(7.39) - X(0.035), RH, { fill: [0.902, 0.902, 0.902] });
  line(X(0.035), yRow(0), X(7.39), yRow(0));
  line(X(0.035), yRow(0), X(0.035), yRow(7));
  line(X(0.035), yRow(5), X(7.39), yRow(5));
  centered(doc, X(0.035), X(7.39), yRow(0) + 2.5, "GENDARMERIE NATIONALE", 10, true);
  doc.text(X(0.084), yRow(1) + 2.5, h.compagnie, { size: 10 });
  // Bloc central : cadre d'enquête et titre du procès-verbal.
  line(X(7.425), yRow(0), X(7.425), yRow(7));
  doc.text(X(7.624), yRow(1) + 2.5, h.cadre, { size: 10, bold: true });
  wrapText(h.title, X(14.047) - X(7.624) - 4, 10, true)
    .slice(0, 2)
    .forEach((l, i) => doc.text(X(7.624), yRow(3) + 2.5 + i * 12, l, { size: 10, bold: true }));
  line(X(7.425), yRow(7), X(14.047), yRow(7));
  // Intitulés (italique 8 pt) et valeurs (gras 10 pt).
  const boxes: [number, number, string, string][] = [
    [0.035, 1.647, "Code unité", h.codeUnite],
    [1.682, 3.651, "Nmr P.V.", h.numPv],
    [3.686, 4.85, "Année", h.annee],
    [4.885, 7.39, "Nmr dossier justice", h.dossierJustice],
    [14.082, 16.051, "Nmr pièce", h.piece],
    [16.086, 18.557, "N° feuillet", ""],
  ];
  for (const [a, b, lab, val] of boxes) {
    line(X(a), yRow(5), X(a), yRow(7));
    line(X(a), yRow(7), X(b), yRow(7));
    if (a > 7) line(X(a), yRow(5), X(b), yRow(5));
    centered(doc, X(a), X(b), yRow(5) + 3.5, lab, 8, false, true);
    if (val) centered(doc, X(a), X(b), yRow(6) + 2.5, val, 10, true);
  }
  line(X(1.647), yRow(7), X(1.682), yRow(7));
  line(X(3.651), yRow(5), X(3.686), yRow(5));
  line(X(4.85), yRow(5), X(4.885), yRow(5));
  line(X(16.051), yRow(5), X(16.086), yRow(5));
  line(X(18.557), yRow(5), X(18.557), yRow(7));
  y = yRow(7) + 0.1 * CM + 4;

  for (const b of d.blocks) render(b);

  // Numéros de feuillet : dans le cartouche (page 1), dans le bandeau (pages suivantes).
  const n = doc.pageCount;
  centered(doc, X(16.086), X(18.557), yRow(6) + 2.5, `1 / ${n}`, 10, true, false, 0);
  for (let i = 1; i < n; i++)
    centered(doc, X(BAND[2][0]), X(BAND[2][1]), TOP, `Feuillet n° ${i + 1} / ${n}`, 10, false, false, i);
  return doc.output();

  function render(b: Block) {
    switch (b.t) {
      case "p":
        para(b.text, { bold: b.bold, align: b.align, x: b.indent ? M + 24 : M, w: b.indent ? W - 24 : W });
        y += 3;
        return;
      case "h":
        need(LH * 3);
        y += 4;
        para(b.text, { bold: true });
        y += 2;
        return;
      case "list":
        for (const it of b.items) {
          para(`- ${it}`, { x: M + 14, w: W - 14 });
          y += 1;
        }
        y += 2;
        return;
      case "gap":
        for (let i = 0; i < b.lines; i++) {
          need(LH);
          y += LH;
        }
        return;
      case "kv": {
        if (b.title) {
          need(LH * 3);
          para(b.title, { bold: true });
        }
        const kw = W * 0.36;
        for (const [k, v] of b.rows) {
          const kl = wrapText(k, kw - 8, 9, true);
          const vl = wrapText(v, W - kw - 8, 9);
          const rh = Math.max(kl.length, vl.length, 1) * 11.5 + 6;
          need(rh);
          doc.rect(M, y, kw, rh, { stroke: BLACK, width: 0.5 });
          doc.rect(M + kw, y, W - kw, rh, { stroke: BLACK, width: 0.5 });
          kl.forEach((l, i) => doc.text(M + 4, y + 3 + i * 11.5, l, { size: 9, bold: true }));
          vl.forEach((l, i) => doc.text(M + kw + 4, y + 3 + i * 11.5, l, { size: 9 }));
          y += rh;
        }
        y += 10;
        return;
      }
      case "sign":
        need(LH * 5);
        y += 6;
        doc.text(M + W / 4 - textW(b.left, 10) / 2, y, b.left, { size: 10 });
        doc.text(M + (3 * W) / 4 - textW(b.right, 10) / 2, y, b.right, { size: 10 });
        y += LH * 5;
        return;
    }
  }
}

function centered(
  doc: PdfDoc,
  x1: number,
  x2: number,
  y: number,
  s: string,
  size: number,
  bold = false,
  italic = false,
  page?: number,
) {
  doc.text(x1 + (x2 - x1 - textW(s, size, bold)) / 2, y, s, { size, bold, italic }, page);
}
