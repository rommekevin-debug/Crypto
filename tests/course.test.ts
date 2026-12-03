import { describe, expect, it } from "vitest";
import { chapterTexts, COURSE, parseInline } from "@/lib/help/course";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";

const ROUTES = ["/recherche", "/dossiers", "/graphe", "/requisition", "/aide", "/cours"];

describe("cours débutant", () => {
  it("slugs uniques", () => {
    expect(new Set(COURSE.map((c) => c.slug)).size).toBe(COURSE.length);
  });

  it("tous les termes renvoient au lexique et tous les liens à une page du site", () => {
    for (const c of COURSE)
      for (const t of chapterTexts(c))
        for (const x of parseInline(t)) {
          if (x.t === "term") expect(GLOSSARY_BY_ID[x.id], `${c.slug} : terme ${x.id}`).toBeDefined();
          if (x.t === "link") expect(ROUTES, `${c.slug} : lien ${x.href}`).toContain(x.href.split("#")[0]);
          if (x.t === "text") expect(x.v, `${c.slug} : balise mal fermée`).not.toMatch(/\[\[|<<|\*\*/);
        }
  });

  it("quiz : réponse valide, au moins deux questions", () => {
    for (const c of COURSE) {
      expect(c.quiz.length).toBeGreaterThanOrEqual(2);
      for (const q of c.quiz) expect(q.answer).toBeLessThan(q.options.length);
    }
  });

  it("tableaux réguliers", () => {
    for (const c of COURSE) for (const b of c.blocks) if (b.type === "table") for (const r of b.rows) expect(r.length).toBe(b.head.length);
  });

  it("analyse du balisage", () => {
    expect(parseInline("a [[usdt|USDT]] b <</cours|ici>> **gras**")).toEqual([
      { t: "text", v: "a " },
      { t: "term", id: "usdt", v: "USDT" },
      { t: "text", v: " b " },
      { t: "link", href: "/cours", v: "ici" },
      { t: "text", v: " " },
      { t: "bold", v: "gras" },
    ]);
  });
});
