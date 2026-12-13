import { HELVETICA, HELVETICA_BOLD } from "./metrics";

/**
 * Générateur PDF minimal, sans dépendance : pages A4, texte en Helvetica / Helvetica-Bold
 * (polices standard du format PDF, rien n'est embarqué ni téléchargé), traits, rectangles, polygones
 * et liens cliquables. Le fichier produit est déterministe : mêmes données → mêmes octets,
 * ce qui permet de recalculer et comparer son empreinte SHA-256.
 */

export const A4 = { w: 595.28, h: 841.89 };

export type Rgb = readonly [number, number, number];
export interface TextOpts {
  size?: number;
  bold?: boolean;
  /** Helvetica-Oblique (même chasse que Helvetica). */
  italic?: boolean;
  color?: Rgb;
}
export interface LineOpts {
  width?: number;
  color?: Rgb;
  dash?: readonly number[];
}

/** Caractères Windows-1252 de la plage 0x80–0x9F (le reste correspond à Latin-1). */
const CP1252: Record<number, number> = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x02dc: 0x98,
  0x2122: 0x99,
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
};
/** Remplacements lisibles pour quelques caractères hors Windows-1252. */
const FALLBACK: Record<string, string> = {
  "→": "->",
  "←": "<-",
  "✓": "v",
  "⚠": "!",
  "≈": "~",
  "−": "-",
  "＋": "+",
  " ": " ",
  " ": " ",
};

/** Convertit un texte en octets Windows-1252 (chaîne d'octets 0–255). Caractère inconnu → « ? ». */
export function toWinAnsi(s: string): string {
  let out = "";
  for (const ch of s.normalize("NFC")) {
    const fb = FALLBACK[ch];
    if (fb) {
      out += fb;
      continue;
    }
    const c = ch.codePointAt(0)!;
    if (c === 9 || c === 10 || c === 13) out += " ";
    else if (c >= 0x20 && c < 0x7f) out += ch;
    else if (c >= 0xa0 && c <= 0xff) out += String.fromCharCode(c);
    else if (CP1252[c]) out += String.fromCharCode(CP1252[c]);
    else out += "?";
  }
  return out;
}

/** Largeur d'un texte en points. */
export function textWidth(s: string, size: number, bold = false): number {
  const w = bold ? HELVETICA_BOLD : HELVETICA;
  let sum = 0;
  for (const ch of toWinAnsi(s)) sum += w[ch.charCodeAt(0)] || 556;
  return (sum * size) / 1000;
}

/** Coupe un texte en lignes de largeur maximale ; un mot trop long (adresse, txid) est coupé net. */
export function wrapText(s: string, maxWidth: number, size: number, bold = false): string[] {
  const lines: string[] = [];
  for (const para of s.split("\n")) {
    let line = "";
    for (const word of para.split(/ +/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (textWidth(candidate, size, bold) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      let rest = word;
      while (textWidth(rest, size, bold) > maxWidth) {
        let n = rest.length - 1;
        while (n > 1 && textWidth(rest.slice(0, n), size, bold) > maxWidth) n--;
        lines.push(rest.slice(0, n));
        rest = rest.slice(n);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();
const rgb = (c: Rgb) => c.map((v) => num(v)).join(" ");
const pdfString = (bytes: string) => {
  let out = "(";
  for (const ch of bytes) {
    const c = ch.charCodeAt(0);
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (c < 32 || c > 126) out += `\\${c.toString(8).padStart(3, "0")}`;
    else out += ch;
  }
  return out + ")";
};

interface Page {
  ops: string[];
  links: { x: number; y: number; w: number; h: number; url?: string; dest?: string }[];
  images: Set<number>;
}

/** Image JPEG (octets du fichier) et ses dimensions en pixels. */
export interface JpegImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

/** Vérifie la signature JPEG (FF D8 … FF D9) : un fichier tronqué ou d'un autre format est refusé. */
export function isJpeg(img: JpegImage): boolean {
  const b = img.bytes;
  return (
    b.length > 4 &&
    b[0] === 0xff &&
    b[1] === 0xd8 &&
    b[b.length - 2] === 0xff &&
    b[b.length - 1] === 0xd9 &&
    Number.isInteger(img.width) &&
    Number.isInteger(img.height) &&
    img.width > 0 &&
    img.height > 0
  );
}

/** Nom de destination interne accepté (lettres, chiffres, tiret). */
const DEST = /^[A-Za-z0-9-]{1,64}$/;

export class PdfDoc {
  private pages: Page[] = [];
  private dests = new Map<string, { page: number; y: number }>();
  private outline: { title: string; dest: string }[] = [];
  private images: JpegImage[] = [];
  private imageIndex = new Map<JpegImage, number>();
  constructor(private readonly info: { title: string; createdAt: Date }) {}

  get pageCount() {
    return this.pages.length;
  }

  addPage(): number {
    this.pages.push({ ops: [], links: [], images: new Set() });
    return this.pages.length - 1;
  }

  private page(i?: number): Page {
    const p = this.pages[i ?? this.pages.length - 1];
    if (!p) throw new Error("Aucune page.");
    return p;
  }

  /** Texte ; (x, y) = coin haut-gauche de la ligne, en points depuis le haut de la page. */
  text(x: number, y: number, s: string, o: TextOpts = {}, pageIndex?: number) {
    const size = o.size ?? 10;
    const base = A4.h - y - size * 0.8;
    this.page(pageIndex).ops.push(
      `BT ${rgb(o.color ?? [0, 0, 0])} rg /${o.bold ? "F2" : o.italic ? "F3" : "F1"} ${num(size)} Tf ${num(x)} ${num(base)} Td ${pdfString(toWinAnsi(s))} Tj ET`,
    );
  }

  line(x1: number, y1: number, x2: number, y2: number, o: LineOpts = {}, pageIndex?: number) {
    this.page(pageIndex).ops.push(
      `q ${rgb(o.color ?? [0, 0, 0])} RG ${num(o.width ?? 0.5)} w [${(o.dash ?? []).map(num).join(" ")}] 0 d ${num(x1)} ${num(A4.h - y1)} m ${num(x2)} ${num(A4.h - y2)} l S Q`,
    );
  }

  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    o: { stroke?: Rgb; fill?: Rgb; width?: number; dash?: readonly number[] } = {},
  ) {
    const paint = o.fill && o.stroke ? "B" : o.fill ? "f" : "S";
    this.page().ops.push(
      `q ${o.fill ? `${rgb(o.fill)} rg ` : ""}${o.stroke ? `${rgb(o.stroke)} RG ` : ""}${num(o.width ?? 0.5)} w [${(o.dash ?? []).map(num).join(" ")}] 0 d ${num(x)} ${num(A4.h - y - h)} ${num(w)} ${num(h)} re ${paint} Q`,
    );
  }

  polygon(points: readonly (readonly [number, number])[], fill: Rgb) {
    const [first, ...rest] = points;
    this.page().ops.push(
      `q ${rgb(fill)} rg ${num(first[0])} ${num(A4.h - first[1])} m ${rest.map(([x, y]) => `${num(x)} ${num(A4.h - y)} l`).join(" ")} h f Q`,
    );
  }

  /** Zone cliquable ouvrant une adresse web (explorateur public). */
  link(x: number, y: number, w: number, h: number, url: string) {
    if (!/^https:\/\/[\x21-\x7e]+$/.test(url)) return;
    this.page().links.push({ x, y, w, h, url });
  }

  /** Point d'arrivée nommé (titre, définition) sur la page en cours, à la hauteur y. */
  anchor(name: string, y: number) {
    if (DEST.test(name) && !this.dests.has(name)) this.dests.set(name, { page: this.pages.length - 1, y });
  }

  hasAnchor(name: string) {
    return this.dests.has(name);
  }

  /** Zone cliquable menant à un point du document (voir anchor) ; ignorée si ce point n'existe pas. */
  internalLink(x: number, y: number, w: number, h: number, dest: string) {
    if (DEST.test(dest)) this.page().links.push({ x, y, w, h, dest });
  }

  /** Signet (panneau latéral des lecteurs PDF) vers un point du document. */
  bookmark(title: string, dest: string) {
    if (DEST.test(dest)) this.outline.push({ title, dest });
  }

  /** Image JPEG dans le rectangle (x, y, w, h), y depuis le haut de la page. Une même image n'est stockée qu'une fois. */
  image(img: JpegImage, x: number, y: number, w: number, h: number) {
    if (!isJpeg(img)) throw new Error("Image JPEG invalide.");
    let i = this.imageIndex.get(img);
    if (i === undefined) {
      i = this.images.push(img) - 1;
      this.imageIndex.set(img, i);
    }
    const p = this.page();
    p.images.add(i);
    p.ops.push(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(A4.h - y - h)} cm /Im${i} Do Q`);
  }

  /** Sérialise le document (PDF 1.4, flux non compressés). */
  output(): Uint8Array {
    const objects: string[] = [];
    const add = (body: string) => {
      objects.push(body);
      return objects.length;
    };
    const catalog = add("");
    const pagesObj = add("");
    const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const f3 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>");
    const imageObjs = this.images.map((img) => {
      let raw = "";
      for (let k = 0; k < img.bytes.length; k++) raw += String.fromCharCode(img.bytes[k]);
      return add(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n${raw}\nendstream`,
      );
    });
    const kids: number[] = [];
    for (const p of this.pages) {
      const content = p.ops.join("\n");
      const contentObj = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      const annots = p.links
        .filter((l) => l.url || (l.dest && this.dests.has(l.dest)))
        .map((l) =>
          add(
            `<< /Type /Annot /Subtype /Link /Rect [${num(l.x)} ${num(A4.h - l.y - l.h)} ${num(l.x + l.w)} ${num(A4.h - l.y)}] /Border [0 0 0] ${
              l.url ? `/A << /S /URI /URI ${pdfString(l.url)} >>` : `/Dest /${l.dest}`
            } >>`,
          ),
        );
      kids.push(
        add(
          `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >>${
            p.images.size ? ` /XObject << ${[...p.images].map((i) => `/Im${i} ${imageObjs[i]} 0 R`).join(" ")} >>` : ""
          } >> /Contents ${contentObj} 0 R${
            annots.length ? ` /Annots [${annots.map((a) => `${a} 0 R`).join(" ")}]` : ""
          } >>`,
        ),
      );
    }
    const destArray = (name: string) => {
      const d = this.dests.get(name)!;
      return `[${kids[d.page]} 0 R /XYZ 0 ${num(A4.h - d.y + 6)} null]`;
    };
    let extra = "";
    if (this.dests.size)
      extra += ` /Dests << ${[...this.dests.keys()].map((k) => `/${k} ${destArray(k)}`).join(" ")} >>`;
    const marks = this.outline.filter((o) => this.dests.has(o.dest));
    if (marks.length) {
      const root = add("");
      const first = objects.length + 1;
      marks.forEach((m, i) => {
        const n = first + i;
        add(
          `<< /Title ${pdfString(toWinAnsi(m.title))} /Parent ${root} 0 R${i > 0 ? ` /Prev ${n - 1} 0 R` : ""}${i < marks.length - 1 ? ` /Next ${n + 1} 0 R` : ""} /Dest ${destArray(m.dest)} >>`,
        );
      });
      objects[root - 1] =
        `<< /Type /Outlines /First ${first} 0 R /Last ${first + marks.length - 1} 0 R /Count ${marks.length} >>`;
      extra += ` /Outlines ${root} 0 R /PageMode /UseOutlines`;
    }
    objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R${extra} >>`;
    objects[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
    const d = this.info.createdAt.toISOString();
    const pdfDate = `D:${d.slice(0, 4)}${d.slice(5, 7)}${d.slice(8, 10)}${d.slice(11, 13)}${d.slice(14, 16)}${d.slice(17, 19)}Z`;
    const infoObj = add(
      `<< /Title ${pdfString(toWinAnsi(this.info.title))} /Producer (Kryptoflux) /CreationDate (${pdfDate}) >>`,
    );

    // En-tête binaire recommandé (octets > 127) pour que le fichier soit traité comme binaire.
    let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
    const offsets: number[] = [];
    objects.forEach((body, i) => {
      offsets.push(out.length);
      out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = out.length;
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
    out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${infoObj} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
    return bytes;
  }
}
