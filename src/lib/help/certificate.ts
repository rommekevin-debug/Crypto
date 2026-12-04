import { z } from "zod";
import { A4, PdfDoc, textWidth, wrapText } from "@/lib/pdf/writer";
import { COURSE, type QuizQuestion } from "./course";

/**
 * Évaluation finale du cours et attestation de suivi.
 * Une question par chapitre ; chaque nouvelle tentative prend la question suivante du quiz de chaque chapitre.
 * L'attestation est fabriquée dans le navigateur : ni le nom ni le résultat ne sont envoyés.
 */

export interface ExamQuestion extends QuizQuestion {
  slug: string;
  chapter: string;
}

export function examQuestions(attempt: number): ExamQuestion[] {
  return COURSE.filter((c) => c.quiz.length > 0).map((c) => ({ ...c.quiz[attempt % c.quiz.length], slug: c.slug, chapter: c.title }));
}

/** Seuil de réussite : 80 % de bonnes réponses. */
export const passMark = (total: number) => Math.ceil(total * 0.8);

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au plus`)
    .regex(/^[^<>{}\\]*$/, "Caractères non autorisés");

export const certificateInput = z.object({
  nom: text(80).min(2, "Indiquez le nom et le prénom"),
  grade: text(60),
  unite: text(120),
  score: z.number().int().min(0),
  total: z.number().int().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type CertificateInput = z.infer<typeof certificateInput>;

const CM = 72 / 2.54;
const INK = [0.12, 0.12, 0.14] as const;
const MUTED = [0.42, 0.42, 0.46] as const;
const ACCENT = [0.16, 0.3, 0.62] as const;

const frDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function certificatePdf(input: CertificateInput, createdAt = new Date()): Uint8Array {
  const i = certificateInput.parse(input);
  const doc = new PdfDoc({ title: "Attestation de suivi — cours Kryptoflux", createdAt });
  doc.addPage();
  const W = A4.w;
  const center = (y: number, s: string, size: number, o: { bold?: boolean; italic?: boolean; color?: readonly [number, number, number] } = {}) => {
    for (const [k, line] of wrapText(s, W - 5 * CM, size, o.bold).entries()) {
      doc.text((W - textWidth(line, size, o.bold)) / 2, y + k * size * 1.35, line, { size, bold: o.bold, italic: o.italic, color: o.color ?? INK });
    }
    return y + wrapText(s, W - 5 * CM, size, o.bold).length * size * 1.35;
  };

  // Double cadre.
  doc.rect(1.2 * CM, 1.2 * CM, W - 2.4 * CM, A4.h - 2.4 * CM, { stroke: ACCENT, width: 1.6 });
  doc.rect(1.5 * CM, 1.5 * CM, W - 3 * CM, A4.h - 3 * CM, { stroke: ACCENT, width: 0.5 });

  let y = 3.6 * CM;
  y = center(y, "KRYPTOFLUX", 11, { bold: true, color: ACCENT });
  y = center(y + 4, "Outil libre d'aide au traçage des cryptoactifs", 9, { color: MUTED });
  doc.line(W / 2 - 2 * CM, y + 14, W / 2 + 2 * CM, y + 14, { color: ACCENT, width: 0.8 });

  y = center(y + 2.2 * CM, "ATTESTATION DE SUIVI", 26, { bold: true });
  y = center(y + 6, "Cours « Les cryptomonnaies pour l'enquêteur »", 13, { color: MUTED });

  y = center(y + 2 * CM, "Le présent document atteste que", 12);
  y = center(y + 14, i.nom, 22, { bold: true });
  const sub = [i.grade, i.unite].filter(Boolean).join(" — ");
  if (sub) y = center(y + 6, sub, 12, { color: MUTED });

  const pct = Math.round((i.score / i.total) * 100);
  y = center(
    y + 1.4 * CM,
    `a suivi les ${COURSE.length} chapitres du cours (bases des cryptomonnaies, Bitcoin, Ethereum et DeFi, portefeuilles et transactions, méthode d'enquête et traçage, cadre juridique et saisie, outils et bonnes pratiques)`,
    12,
  );
  y = center(y + 10, `et a réussi l'évaluation finale avec ${i.score} bonnes réponses sur ${i.total} (${pct} %),`, 12);
  y = center(y + 2, `le ${frDate(i.date)}.`, 12);

  // Encadré du résultat.
  const bw = 7 * CM;
  const by = y + 1 * CM;
  doc.rect((W - bw) / 2, by, bw, 1.9 * CM, { stroke: ACCENT, width: 0.8, fill: [0.95, 0.96, 0.99] });
  center(by + 0.45 * CM, "RÉSULTAT", 8.5, { bold: true, color: ACCENT });
  center(by + 0.95 * CM, `${i.score} / ${i.total}  ·  ${pct} %`, 16, { bold: true });

  // Signature de l'intéressé et visa éventuel du supérieur.
  const sy = A4.h - 6.6 * CM;
  const colW = 6.5 * CM;
  const lx = 2.6 * CM;
  const rx = W - 2.6 * CM - colW;
  doc.text(lx, sy, "Signature de l'intéressé(e)", { size: 9.5, color: MUTED });
  doc.text(rx, sy, "Visa du supérieur hiérarchique (facultatif)", { size: 9.5, color: MUTED });
  doc.line(lx, sy + 1.8 * CM, lx + colW, sy + 1.8 * CM, { color: MUTED, width: 0.5, dash: [2, 2] });
  doc.line(rx, sy + 1.8 * CM, rx + colW, sy + 1.8 * CM, { color: MUTED, width: 0.5, dash: [2, 2] });

  center(
    A4.h - 3.3 * CM,
    "Attestation d'auto-formation établie par l'intéressé(e) à l'issue du cours en ligne Kryptoflux. Elle ne constitue ni un diplôme ni une certification ou une habilitation officielle.",
    8.5,
    { italic: true, color: MUTED },
  );
  return doc.output();
}
