import { describe, expect, it } from "vitest";
import { certificateInput, certificatePdf, examQuestions, passMark } from "@/lib/help/certificate";
import { COURSE, VIDEO_IDS } from "@/lib/help/course";

describe("évaluation finale et attestation", () => {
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

  it("refuse un nom vide ou des caractères de balisage", () => {
    const base = { grade: "", unite: "", score: 20, total: 23, date: "2026-12-04" };
    expect(certificateInput.safeParse({ ...base, nom: " " }).success).toBe(false);
    expect(certificateInput.safeParse({ ...base, nom: "<script>" }).success).toBe(false);
    expect(certificateInput.safeParse({ ...base, nom: "Camille Martin" }).success).toBe(true);
  });

  it("produit un PDF d'une page avec le nom et le score", () => {
    const pdf = certificatePdf({ nom: "Camille Martin", grade: "", unite: "", score: 20, total: 23, date: "2026-12-04" }, new Date("2026-12-04T10:00:00Z"));
    const s = new TextDecoder("latin1").decode(pdf);
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect(s).toContain("(Camille Martin)");
    expect(s).toContain("20 / 23");
    expect(s).toContain("/Count 1");
  });

  it("chaque vidéo est placée dans un chapitre", () => {
    const used = COURSE.flatMap((c) => c.blocks.flatMap((b) => (b.type === "video" ? [b.id] : [])));
    expect([...used].sort()).toEqual([...VIDEO_IDS].sort());
  });
});
