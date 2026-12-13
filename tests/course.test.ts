import { describe, expect, it } from "vitest";
import { chapterTexts, COURSE, DIAGRAM_IDS, PARTS, parseInline } from "@/lib/help/course";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";
import { SOURCES_BY_ID } from "@/lib/help/sources";

const ROUTES = ["/", "/recherche", "/dossiers", "/graphe", "/requisition", "/aide", "/cours"];

describe("cours débutant", () => {
  it("slugs uniques", () => {
    expect(new Set(COURSE.map((c) => c.slug)).size).toBe(COURSE.length);
  });

  it("tous les termes renvoient au lexique et tous les liens à une page du site", () => {
    for (const c of COURSE)
      for (const t of [...chapterTexts(c), ...c.quiz.map((q) => q.why)])
        for (const x of parseInline(t)) {
          if (x.t === "term") expect(GLOSSARY_BY_ID[x.id], `${c.slug} : terme ${x.id}`).toBeDefined();
          if (x.t === "source") expect(SOURCES_BY_ID[x.id], `${c.slug} : source ${x.id}`).toBeDefined();
          if (x.t === "link") {
            const path = x.href.split("#")[0];
            const sub = path.match(/^\/cours\/(.+)$/);
            if (sub)
              expect(
                COURSE.map((k) => k.slug),
                `${c.slug} : chapitre ${sub[1]}`,
              ).toContain(sub[1]);
            else expect(ROUTES, `${c.slug} : lien ${x.href}`).toContain(path);
          }
          if (x.t === "text" || x.t === "bold")
            expect(x.v, `${c.slug} : balise mal fermée`).not.toMatch(/\[\[|<<|\*\*/);
        }
  });

  it("quiz : réponse valide, au moins deux questions", () => {
    for (const c of COURSE) {
      expect(c.quiz.length).toBeGreaterThanOrEqual(2);
      for (const q of c.quiz) expect(q.answer).toBeLessThan(q.options.length);
    }
  });

  it("schémas connus, cartes et chiffres non vides", () => {
    for (const c of COURSE)
      for (const b of c.blocks) {
        if (b.type === "diagram") expect(DIAGRAM_IDS).toContain(b.id);
        if (b.type === "cards" || b.type === "chiffres") expect(b.items.length).toBeGreaterThan(1);
      }
  });

  it("chaque chapitre appartient à une seule partie du sommaire", () => {
    const all = PARTS.flatMap((p) => p.slugs as readonly string[]);
    expect([...all].sort()).toEqual(COURSE.map((c) => c.slug).sort());
  });

  it("chaque schéma est utilisé, listes à cocher non vides", () => {
    const used = new Set(COURSE.flatMap((c) => c.blocks.flatMap((b) => (b.type === "diagram" ? [b.id] : []))));
    for (const id of DIAGRAM_IDS) expect(used.has(id), id).toBe(true);
    for (const c of COURSE)
      for (const b of c.blocks) if (b.type === "checklist") expect(b.items.length).toBeGreaterThan(1);
  });

  it("slugs uniques", () => {
    expect(new Set(COURSE.map((c) => c.slug)).size).toBe(COURSE.length);
  });

  it("tableaux réguliers", () => {
    for (const c of COURSE)
      for (const b of c.blocks) if (b.type === "table") for (const r of b.rows) expect(r.length).toBe(b.head.length);
  });

  it("sources des chapitres connues", () => {
    for (const c of COURSE)
      for (const r of c.sources ?? []) expect(SOURCES_BY_ID[r.id], `${c.slug} : ${r.id}`).toBeDefined();
  });

  it("analyse du balisage : source officielle", () => {
    expect(parseInline("voir <<src:cp-313-1|art. 313-1 CP>>.")).toEqual([
      { t: "text", v: "voir " },
      { t: "source", id: "cp-313-1", v: "art. 313-1 CP" },
      { t: "text", v: "." },
    ]);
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
