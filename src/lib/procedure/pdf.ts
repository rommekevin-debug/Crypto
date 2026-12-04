import { A4, PdfDoc, textWidth as textW, wrapText } from "@/lib/pdf/writer";
import type { Block, PvDoc } from "./doc";

/** Rendu PDF d'un PV (impression, ou version vierge à remplir à la main). */

const M = 42;
const W = A4.w - 2 * M;
const BOTTOM = A4.h - 46;
const SIZE = 10;
const LH = 13.2;
const BLACK = [0, 0, 0] as const;
const GREY = [0.35, 0.35, 0.35] as const;

export function buildPvPdf(d: PvDoc, createdAt: Date): Uint8Array {
  const doc = new PdfDoc({ title: d.header.title, createdAt });
  let y = M;
  doc.addPage();
  const need = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage();
      y = M;
    }
  };
  const para = (s: string, o: { bold?: boolean; x?: number; w?: number; align?: "right" | "center"; size?: number } = {}) => {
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

  // Cartouche.
  const h = d.header;
  doc.text(M, y, "GENDARMERIE NATIONALE", { size: 10, bold: true });
  rightText(doc, M + W, y, h.cadre, 10, true);
  y += 14;
  doc.text(M, y, h.compagnie, { size: 9.5 });
  const titleLines = wrapText(h.title, W * 0.55, 10, true);
  titleLines.forEach((l, i) => rightText(doc, M + W, y + i * 13, l, 10, true));
  y += Math.max(14, titleLines.length * 13) + 4;
  const labels = ["Code unité", "N° P.V.", "Année", "N° dossier justice", "N° pièce", "N° feuillet"];
  const values = [h.codeUnite, h.numPv, h.annee, h.dossierJustice, h.piece, ""];
  const cw = W / 6;
  labels.forEach((l, i) => {
    doc.rect(M + i * cw, y, cw, 14, { stroke: BLACK, width: 0.5 });
    doc.text(M + i * cw + 3, y + 3.5, l, { size: 7, color: GREY });
    doc.rect(M + i * cw, y + 14, cw, 16, { stroke: BLACK, width: 0.5 });
    doc.text(M + i * cw + 3, y + 18, values[i], { size: 9 });
  });
  y += 42;

  for (const b of d.blocks) render(b);

  // Numéros de feuillet (cartouche + pied de page).
  const n = doc.pageCount;
  doc.text(M + 5 * cw + 3, M + 14 + Math.max(14, titleLines.length * 13) + 4 + 18, `1 / ${n}`, { size: 9 }, 0);
  for (let i = 0; i < n; i++) {
    const s = `Feuillet ${i + 1} / ${n}`;
    doc.text(M + (W - textW(s, 8)) / 2, A4.h - 30, s, { size: 8, color: GREY }, i);
  }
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


function rightText(doc: PdfDoc, right: number, y: number, s: string, size: number, bold = false) {
  doc.text(right - textW(s, size, bold), y, s, { size, bold });
}
