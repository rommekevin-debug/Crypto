import { describe, expect, it } from "vitest";
import { examQuestions, passMark } from "@/lib/help/exam";
import { COURSE, VIDEO_IDS } from "@/lib/help/course";

describe("évaluation finale", () => {
  it("une question par chapitre, différente à la tentative suivante", () => {
    const a = examQuestions(0);
    const b = examQuestions(1);
    expect(a).toHaveLength(COURSE.length);
    expect(a.map((q) => q.slug)).toEqual(COURSE.map((c) => c.slug));
    expect(a.filter((q, i) => q.q !== b[i].q).length).toBe(COURSE.length);
    for (const q of a) expect(q.answer).toBeLessThan(q.options.length);
  });

  it("seuil de 80 %", () => {
    expect(passMark(23)).toBe(19);
    expect(passMark(10)).toBe(8);
  });

  it("chaque vidéo est placée dans un chapitre", () => {
    const used = COURSE.flatMap((c) => c.blocks.flatMap((b) => (b.type === "video" ? [b.id] : [])));
    expect([...used].sort()).toEqual([...VIDEO_IDS].sort());
  });
});
