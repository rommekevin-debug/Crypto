import {
  type Block,
  type Chapter,
  COURSE,
  type DiagramId,
  NOTE_TITLES,
  parseInline,
  PARTS,
  partOf,
} from "@/lib/help/course";
import { GLOSSARY_BY_ID, termLabel } from "@/lib/help/glossary";
import { SOURCES_BY_ID, type SourceRef } from "@/lib/help/sources";
import { VIDEO_SCRIPTS } from "@/lib/help/video-scripts";
import { A4, isJpeg, type JpegImage, PdfDoc, type Rgb, textWidth } from "@/lib/pdf/writer";

/**
 * Export PDF du cours (un chapitre ou le cours entier), pour le lire hors ligne.
 * Les schémas sont repris en image (dessinés dans le navigateur, voir `diagram-images.ts`) ; à défaut
 * d'image, leur légende est écrite à leur place. Les autres éléments interactifs (vidéos, cartes à
 * retourner, cas pratiques, quiz) sont repris en texte, sans perte d'information (commentaire de
 * chaque plan des vidéos, recto et verso des cartes, situation, question et réponse du cas, questions du
 * quiz avec la bonne réponse et l'explication). Chaque terme du lexique renvoie, par un lien cliquable, à
 * sa définition en annexe ; les sources officielles sont des liens vers Légifrance, EUR-Lex, etc.
 * Fonction pure : mêmes chapitres et même date → mêmes octets.
 */

export const COURSE_TITLE = "Les cryptomonnaies pour l'enquêteur";

export interface CoursePdfInput {
  /** Chapitres à exporter, dans l'ordre du cours. */
  chapters: Chapter[];
  generatedAt: Date;
  /** Adresse du site (https uniquement) : rend cliquables les liens vers les pages de Kryptoflux. */
  origin?: string;
  /** Image de chaque schéma (JPEG). Un schéma sans image est remplacé par sa légende. */
  diagrams?: Partial<Record<DiagramId, JpegImage>>;
}

const M = 50;
const W = A4.w - 2 * M;
const TOP = 52;
const BOTTOM = A4.h - 56;
const BODY = 10;
const LH = 14;
const INK: Rgb = [0.1, 0.11, 0.13];
const GREY: Rgb = [0.42, 0.43, 0.47];
const LIGHT: Rgb = [0.95, 0.96, 0.97];
const BORDER: Rgb = [0.8, 0.82, 0.86];
const LINK: Rgb = [0.1, 0.3, 0.75];
const GREEN: Rgb = [0.08, 0.5, 0.25];
const NOTE_COLOR: Record<keyof typeof NOTE_TITLES, Rgb> = {
  retenir: [0.1, 0.3, 0.75],
  terrain: [0.08, 0.5, 0.25],
  attention: [0.75, 0.15, 0.1],
};
const CASE_COLOR: Rgb = [0.8, 0.42, 0.05];
const PART_RGB: Record<(typeof PARTS)[number]["tone"], Rgb> = {
  primary: [0.15, 0.17, 0.22],
  probable: [0.65, 0.4, 0.05],
  hypothese: [0.5, 0.2, 0.8],
  out: [0.8, 0.42, 0.05],
  danger: [0.75, 0.15, 0.1],
  in: [0.08, 0.5, 0.25],
};

interface Style {
  bold?: boolean;
  italic?: boolean;
  color?: Rgb;
  url?: string;
  dest?: string;
}
interface Piece extends Style {
  text: string;
  /** Espace avant ce mot. */
  space: boolean;
}
type Line = Piece[];

const termDest = (id: string) => `def-${id}`;
const chapterDest = (slug: string) => `chap-${slug}`;

class CourseWriter {
  doc: PdfDoc;
  y = TOP;
  terms = new Set<string>();

  constructor(
    title: string,
    at: Date,
    private readonly origin: string | null,
    private readonly diagrams: Partial<Record<DiagramId, JpegImage>> = {},
  ) {
    this.doc = new PdfDoc({ title, createdAt: at });
    this.newPage();
  }

  newPage() {
    this.doc.addPage();
    this.doc.text(M, 24, `Kryptoflux · ${COURSE_TITLE}`, { size: 7.5, color: GREY });
    this.y = TOP;
  }

  ensure(h: number) {
    if (this.y + h > BOTTOM) this.newPage();
  }

  gap(h = 6) {
    this.y += h;
  }

  /** Texte balisé du cours → morceaux stylés ; les termes et sources deviennent des liens. */
  runs(s: string, base: Style = {}): (Style & { text: string })[] {
    return parseInline(s).map((x) => {
      switch (x.t) {
        case "bold":
          return { ...base, text: x.v, bold: true };
        case "term": {
          const g = GLOSSARY_BY_ID[x.id];
          if (!g) return { ...base, text: x.v };
          this.terms.add(x.id);
          return {
            ...base,
            text: x.v || termLabel(x.id),
            bold: base.bold || x.bold,
            color: LINK,
            dest: termDest(x.id),
          };
        }
        case "source": {
          const src = SOURCES_BY_ID[x.id];
          return src ? { ...base, text: x.v, color: LINK, url: src.url } : { ...base, text: x.v };
        }
        case "link":
          return this.origin ? { ...base, text: x.v, color: LINK, url: this.origin + x.href } : { ...base, text: x.v };
        default:
          return { ...base, text: x.v };
      }
    });
  }

  /** Découpe des morceaux stylés en lignes de largeur maximale. */
  wrap(runs: (Style & { text: string })[], width: number, size: number): Line[] {
    const lines: Line[] = [];
    let line: Line = [];
    let w = 0;
    let pendingSpace = false;
    const space = textWidth(" ", size);
    const push = () => {
      lines.push(line);
      line = [];
      w = 0;
    };
    for (const r of runs) {
      const parts = r.text.split(/(\s+)/);
      for (const part of parts) {
        if (part === "") continue;
        if (/^\s+$/.test(part)) {
          if (part.includes("\n")) {
            push();
            pendingSpace = false;
          } else pendingSpace = true;
          continue;
        }
        let word = part;
        const style: Style = { bold: r.bold, italic: r.italic, color: r.color, url: r.url, dest: r.dest };
        let ww = textWidth(word, size, r.bold);
        const lead = line.length && pendingSpace ? space : 0;
        if (w + lead + ww > width && line.length) {
          push();
        }
        // Mot plus long qu'une ligne (adresse, identifiant) : coupé net.
        while (ww > width) {
          let n = word.length - 1;
          while (n > 1 && textWidth(word.slice(0, n), size, r.bold) > width) n--;
          line.push({ ...style, text: word.slice(0, n), space: false });
          push();
          word = word.slice(n);
          ww = textWidth(word, size, r.bold);
        }
        const sp = line.length > 0 && pendingSpace;
        line.push({ ...style, text: word, space: sp });
        w += (sp ? space : 0) + ww;
        pendingSpace = false;
      }
    }
    if (line.length || !lines.length) push();
    return lines;
  }

  /** Dessine une ligne déjà découpée ; les liens sont soulignés et cliquables. */
  drawLine(line: Line, x: number, y: number, size: number, color: Rgb = INK) {
    const space = textWidth(" ", size);
    let cx = x;
    let prev: string | null = null;
    for (const p of line) {
      const key = p.url ?? p.dest ?? null;
      // Un lien sur plusieurs mots est souligné et cliquable d'un seul tenant, espaces compris.
      const join = p.space && key !== null && key === prev ? space : 0;
      if (p.space) cx += space;
      const w = textWidth(p.text, size, p.bold);
      this.doc.text(cx, y, p.text, { size, bold: p.bold, italic: p.italic, color: p.color ?? color });
      if (key) {
        this.doc.line(cx - join, y + size + 0.6, cx + w, y + size + 0.6, { width: 0.4, color: p.color ?? LINK });
        if (p.url) this.doc.link(cx - join, y - 1, w + join, size + 3, p.url);
        else if (p.dest) this.doc.internalLink(cx - join, y - 1, w + join, size + 3, p.dest);
      }
      prev = key;
      cx += w;
    }
  }

  /** Paragraphe balisé, avec retrait et filet coloré facultatifs (encadrés). */
  rich(s: string, o: { size?: number; indent?: number; base?: Style; bar?: Rgb; color?: Rgb } = {}) {
    const size = o.size ?? BODY;
    const lh = size * 1.4;
    const indent = o.indent ?? 0;
    for (const l of this.wrap(this.runs(s, o.base), W - indent, size)) {
      this.ensure(lh);
      if (o.bar) this.doc.rect(M, this.y - 2, 2.5, lh, { fill: o.bar });
      this.drawLine(l, M + indent, this.y, size, o.color);
      this.y += lh;
    }
  }

  heading(s: string, size = 12.5) {
    this.ensure(LH * 3);
    this.gap(8);
    this.rich(s, { size, base: { bold: true } });
    this.gap(2);
  }

  /** Puce ou numéro, puis texte en retrait. */
  item(marker: string, s: string, o: { indent?: number; bar?: Rgb; size?: number } = {}) {
    const indent = o.indent ?? 0;
    const size = o.size ?? BODY;
    const lh = size * 1.4;
    const lines = this.wrap(this.runs(s), W - indent - 16, size);
    lines.forEach((l, k) => {
      this.ensure(lh);
      if (o.bar) this.doc.rect(M, this.y - 2, 2.5, lh, { fill: o.bar });
      if (k === 0) this.doc.text(M + indent, this.y, marker, { size, color: GREY, bold: true });
      this.drawLine(l, M + indent + 16, this.y, size);
      this.y += lh;
    });
  }

  /** Case à cocher dessinée (le caractère n'existe pas dans les polices standard du PDF). */
  checkbox(s: string) {
    const lines = this.wrap(this.runs(s), W - 30, BODY);
    lines.forEach((l, k) => {
      this.ensure(LH);
      if (k === 0) this.doc.rect(M + 12, this.y + 1, 8, 8, { stroke: GREY, width: 0.8 });
      this.drawLine(l, M + 28, this.y, BODY);
      this.y += LH;
    });
  }

  table(head: string[], rows: string[][]) {
    const size = 8.5;
    const lh = size * 1.35;
    const pad = 4;
    const n = head.length;
    const widths = head.map(() => W / n);
    const cellLines = (cells: string[], bold: boolean) =>
      cells.map((c, i) => this.wrap(this.runs(c, bold ? { bold: true } : {}), widths[i] - 2 * pad, size));
    const draw = (lines: Line[][], fill?: Rgb) => {
      const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
      this.ensure(h);
      this.doc.rect(M, this.y, W, h, { stroke: BORDER, fill, width: 0.5 });
      let x = M;
      lines.forEach((ls, i) => {
        if (i > 0) this.doc.line(x, this.y, x, this.y + h, { color: BORDER });
        ls.forEach((l, j) => this.drawLine(l, x + pad, this.y + pad + j * lh, size));
        x += widths[i];
      });
      this.y += h;
    };
    const header = cellLines(head, true);
    this.ensure(lh * 4);
    draw(header, LIGHT);
    for (const r of rows) {
      const lines = cellLines(r, false);
      const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
      if (this.y + h > BOTTOM) {
        this.newPage();
        draw(header, LIGHT);
      }
      draw(lines);
    }
  }

  /** Lien « à voir dans l'application » pour les éléments animés. */
  online(slug: string, what: string) {
    const label = `Voir ${what} dans le chapitre en ligne`;
    if (!this.origin)
      return this.rich(`(${what[0].toUpperCase()}${what.slice(1)} se consulte dans l'application.)`, {
        size: 8.5,
        color: GREY,
        base: { italic: true },
      });
    this.ensure(LH);
    const w = textWidth(label, 8.5);
    this.doc.text(M, this.y, label, { size: 8.5, color: LINK, italic: true });
    this.doc.line(M, this.y + 9.1, M + w, this.y + 9.1, { width: 0.4, color: LINK });
    this.doc.link(M, this.y - 1, w, 11, `${this.origin}/cours/${slug}`);
    this.y += 12;
  }

  block(b: Block, slug: string) {
    switch (b.type) {
      case "p":
        this.rich(b.text);
        this.gap();
        return;
      case "h":
        this.heading(b.text, 12);
        return;
      case "list":
        b.items.forEach((t, k) => this.item(b.ordered ? `${k + 1}.` : "•", t, { indent: 6 }));
        this.gap();
        return;
      case "note": {
        const c = NOTE_COLOR[b.tone];
        this.ensure(LH * 3);
        this.rich(NOTE_TITLES[b.tone], { indent: 10, base: { bold: true, color: c }, bar: c, size: 9 });
        this.rich(b.text, { indent: 10, bar: c });
        this.gap(8);
        return;
      }
      case "table":
        this.table(b.head, b.rows);
        this.gap(8);
        return;
      case "chiffres":
        this.rich("Chiffres clés", { size: 9, base: { bold: true, color: GREY } });
        for (const x of b.items) this.item("•", `**${x.value}** : ${x.label}`, { indent: 6 });
        this.gap();
        return;
      case "cas":
        this.ensure(LH * 4);
        this.rich(`Cas pratique · ${b.title}`, {
          indent: 10,
          base: { bold: true, color: CASE_COLOR },
          bar: CASE_COLOR,
        });
        this.rich("La situation", { indent: 10, size: 8.5, base: { bold: true, color: GREY }, bar: CASE_COLOR });
        this.rich(b.text, { indent: 10, bar: CASE_COLOR });
        this.rich("La question", { indent: 10, size: 8.5, base: { bold: true, color: GREY }, bar: CASE_COLOR });
        this.rich(b.question, { indent: 10, bar: CASE_COLOR, base: { bold: true } });
        this.rich("La réponse", { indent: 10, size: 8.5, base: { bold: true, color: GREEN }, bar: CASE_COLOR });
        this.rich(b.answer, { indent: 10, bar: CASE_COLOR });
        this.gap(8);
        return;
      case "cards":
        this.rich("Cartes mémoire (recto : verso)", { size: 9, base: { bold: true, color: GREY } });
        for (const x of b.items) this.item("•", `**${x.front}** : ${x.back}`, { indent: 6 });
        this.gap();
        return;
      case "checklist":
        this.ensure(LH * 3);
        this.rich(b.title, { base: { bold: true } });
        for (const t of b.items) this.checkbox(t);
        this.gap();
        return;
      case "diagram": {
        const img = this.diagrams[b.id];
        if (img && isJpeg(img)) {
          // Même largeur relative qu'à l'écran (le schéma est dessiné pour 360 unités de large).
          const w = Math.min(W, 380);
          const h = (w * img.height) / img.width;
          this.ensure(h + 8);
          const x = M + (W - w) / 2;
          this.doc.image(img, x, this.y, w, h);
          this.doc.rect(x, this.y, w, h, { stroke: BORDER, width: 0.6 });
          this.y += h;
          this.gap(10);
          return;
        }
        this.ensure(LH * 2);
        this.rich(`Schéma : ${b.caption}`, { base: { italic: true } });
        this.online(slug, "le schéma");
        this.gap();
        return;
      }
      case "video": {
        const v = VIDEO_SCRIPTS[b.id];
        this.ensure(LH * 3);
        this.rich(`Vidéo : ${v?.title ?? b.title}`, { base: { bold: true } });
        v?.scenes.forEach((t, k) => this.item(`${k + 1}.`, t, { indent: 6 }));
        this.online(slug, "l'animation");
        this.gap();
        return;
      }
    }
  }

  sources(refs: SourceRef[], size = 8.5) {
    for (const r of refs) {
      const s = SOURCES_BY_ID[r.id];
      if (!s) continue;
      const parts = [s.title, r.detail, s.publisher, s.note].filter(Boolean).join(" · ");
      const lines = this.wrap([{ text: parts }], W - 16, size);
      lines.forEach((l, k) => {
        this.ensure(size * 1.4);
        if (k === 0) this.doc.text(M + 6, this.y, "•", { size, color: GREY });
        this.drawLine(l, M + 16, this.y, size, GREY);
        this.y += size * 1.4;
      });
      // Adresse complète, cliquable.
      for (const l of this.wrap([{ text: s.url, color: LINK, url: s.url }], W - 16, size - 0.5)) {
        this.ensure(size * 1.4);
        this.drawLine(l, M + 16, this.y, size - 0.5);
        this.y += size * 1.4;
      }
    }
  }

  chapter(c: Chapter) {
    const idx = COURSE.findIndex((x) => x.slug === c.slug);
    const part = partOf(c.slug);
    const tone = part ? PART_RGB[PARTS[part.index].tone] : INK;
    this.ensure(140);
    this.doc.anchor(chapterDest(c.slug), this.y);
    this.doc.bookmark(`${idx + 1}. ${c.title}`, chapterDest(c.slug));
    this.doc.rect(M, this.y, W, 3, { fill: tone });
    this.gap(12);
    if (part) this.rich(`Partie ${part.index + 1} · ${part.title}`, { size: 9, base: { bold: true, color: tone } });
    this.rich(`Chapitre ${idx + 1} sur ${COURSE.length} · ${c.minutes} min de lecture`, { size: 8.5, color: GREY });
    this.gap(2);
    this.rich(c.title, { size: 18, base: { bold: true } });
    this.gap(2);
    this.rich(c.summary, { color: GREY });
    this.gap(10);
    for (const b of c.blocks) this.block(b, c.slug);

    if (c.sources?.length) {
      this.heading("Sources", 11);
      this.sources(c.sources);
    }

    this.heading("Vérifiez vos acquis", 12);
    this.rich("La bonne réponse est en vert, suivie de son explication.", { size: 8.5, color: GREY });
    this.gap(4);
    c.quiz.forEach((q, k) => {
      this.ensure(LH * 5);
      this.rich(`${k + 1}. ${q.q}`, { base: { bold: true } });
      q.options.forEach((o, oi) => {
        const good = oi === q.answer;
        const lines = this.wrap(
          this.runs(good ? `${o} (bonne réponse)` : o, good ? { bold: true, color: GREEN } : {}),
          W - 30,
          9.5,
        );
        lines.forEach((l, j) => {
          this.ensure(13);
          if (j === 0)
            this.doc.text(M + 12, this.y, `${String.fromCharCode(65 + oi)}.`, {
              size: 9.5,
              bold: good,
              color: good ? GREEN : GREY,
            });
          this.drawLine(l, M + 28, this.y, 9.5);
          this.y += 13;
        });
      });
      this.rich(`Pourquoi : ${q.why}`, { indent: 12, size: 9, color: GREY });
      this.gap(6);
    });
  }

  /** Annexe : définitions de tous les termes du lexique utilisés, par ordre alphabétique. */
  glossary() {
    // Les renvois « Voir aussi » d'un terme cité sont ajoutés aussi, pour que leurs liens mènent quelque part.
    for (const id of [...this.terms])
      for (const s of GLOSSARY_BY_ID[id]?.see ?? []) if (GLOSSARY_BY_ID[s]) this.terms.add(s);
    const ids = [...this.terms].sort((a, b) => GLOSSARY_BY_ID[a].term.localeCompare(GLOSSARY_BY_ID[b].term, "fr"));
    if (!ids.length) return;
    this.newPage();
    this.doc.anchor("definitions", this.y);
    this.doc.bookmark("Définitions (lexique)", "definitions");
    this.rich("Définitions", { size: 18, base: { bold: true } });
    this.rich("Termes du lexique cités dans ce document. Dans le texte, chaque terme souligné en bleu renvoie ici.", {
      size: 9,
      color: GREY,
    });
    this.gap(8);
    for (const id of ids) {
      const g = GLOSSARY_BY_ID[id];
      this.ensure(LH * 3);
      this.doc.anchor(termDest(id), this.y);
      this.rich(g.term, { size: 10.5, base: { bold: true } });
      this.rich(g.short);
      if (g.long) this.rich(g.long, { size: 9, color: GREY });
      if (g.example) this.rich(`Exemple : ${g.example}`, { size: 9, color: GREY, base: { italic: true } });
      if (g.see?.length) {
        const see = g.see.filter((s) => GLOSSARY_BY_ID[s]).map((s) => `[[${s}|${GLOSSARY_BY_ID[s].term}]]`);
        if (see.length) this.rich(`Voir aussi : ${see.join(", ")}`, { size: 9 });
      }
      if (g.sources?.length) this.sources(g.sources.map((s) => ({ id: s })));
      this.gap(8);
    }
  }

  footers(note: string) {
    const n = this.doc.pageCount;
    for (let i = 0; i < n; i++) {
      this.doc.line(M, A4.h - 42, M + W, A4.h - 42, { color: BORDER }, i);
      this.doc.text(M, A4.h - 36, note, { size: 7, color: GREY }, i);
      const p = `${i + 1} / ${n}`;
      this.doc.text(M + W - textWidth(p, 7), A4.h - 36, p, { size: 7, color: GREY }, i);
    }
  }
}

const day = (d: Date) => d.toISOString().slice(0, 10).split("-").reverse().join("/");

export function buildCoursePdf(input: CoursePdfInput): Uint8Array {
  const origin = input.origin && /^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(input.origin) ? input.origin : null;
  const whole = input.chapters.length > 1;
  const title = whole
    ? `${COURSE_TITLE} (cours complet)`
    : `${input.chapters[0]?.title ?? COURSE_TITLE} (cours Kryptoflux)`;
  const w = new CourseWriter(title, input.generatedAt, origin, input.diagrams);

  if (whole) {
    w.gap(60);
    w.rich("Kryptoflux · Cours", { size: 10, base: { bold: true, color: GREY } });
    w.rich(COURSE_TITLE, { size: 24, base: { bold: true } });
    w.gap(4);
    w.rich(
      `${input.chapters.length} chapitres · ${input.chapters.reduce((s, c) => s + c.minutes, 0)} min de lecture · version du ${day(input.generatedAt)}`,
      { color: GREY },
    );
    w.gap(20);
    w.rich("Sommaire", { size: 13, base: { bold: true } });
    w.gap(4);
    for (const [pi, p] of PARTS.entries()) {
      const chaps = input.chapters.filter((c) => (p.slugs as readonly string[]).includes(c.slug));
      if (!chaps.length) continue;
      w.gap(4);
      w.rich(`Partie ${pi + 1} · ${p.title}`, { size: 10, base: { bold: true, color: PART_RGB[p.tone] } });
      for (const c of chaps) {
        const label = `${COURSE.indexOf(c) + 1}. ${c.title}`;
        w.ensure(LH);
        const tw = textWidth(label, 10);
        w.doc.text(M + 10, w.y, label, { size: 10, color: LINK });
        w.doc.internalLink(M + 10, w.y - 1, tw, 13, chapterDest(c.slug));
        w.y += LH;
      }
    }
    w.gap(6);
    w.ensure(LH);
    w.doc.text(M, w.y, "Définitions (lexique), en fin de document", { size: 10, color: LINK });
    w.doc.internalLink(M, w.y - 1, textWidth("Définitions (lexique), en fin de document", 10), 13, "definitions");
    w.y += LH;
    w.gap(14);
    w.rich(
      "Version imprimable : les schémas, vidéos, cartes et cas pratiques interactifs sont repris en texte. Les termes soulignés en bleu renvoient à leur définition, les sources aux textes officiels.",
      { size: 9, color: GREY },
    );
  }

  input.chapters.forEach((c, k) => {
    if (whole || k > 0) w.newPage();
    w.chapter(c);
  });
  w.glossary();
  w.footers(
    `Kryptoflux · document de formation, exporté le ${day(input.generatedAt)} · ne remplace pas les textes officiels`,
  );
  return w.doc.output();
}

/** Nom du fichier : « kryptoflux_cours_<chapitre>.pdf » ou « kryptoflux_cours_complet.pdf ». */
export function coursePdfName(chapters: Chapter[]): string {
  return chapters.length === 1 ? `kryptoflux_cours_${chapters[0].slug}.pdf` : "kryptoflux_cours_complet.pdf";
}
