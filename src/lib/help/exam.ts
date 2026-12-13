import { COURSE, type QuizQuestion } from "./course";

/**
 * Évaluation finale du cours (auto-contrôle, rien n'est enregistré ni envoyé).
 * Une question par chapitre ; chaque nouvelle tentative prend la question suivante du quiz de chaque chapitre.
 */

export interface ExamQuestion extends QuizQuestion {
  slug: string;
  chapter: string;
}

export function examQuestions(attempt: number): ExamQuestion[] {
  return COURSE.filter((c) => c.quiz.length > 0).map((c) => ({
    ...c.quiz[attempt % c.quiz.length],
    slug: c.slug,
    chapter: c.title,
  }));
}

/** Seuil de réussite conseillé : 80 % de bonnes réponses. */
export const passMark = (total: number) => Math.ceil(total * 0.8);
