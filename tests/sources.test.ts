import { describe, expect, it } from "vitest";
import { chapterTexts, COURSE, parseInline } from "@/lib/help/course";
import { GLOSSARY } from "@/lib/help/glossary";
import { SOURCES, SOURCES_BY_ID } from "@/lib/help/sources";

/** Sites officiels admis dans le registre des sources. */
const HOSTS = [
  "www.legifrance.gouv.fr",
  "eur-lex.europa.eu",
  "www.amf-france.org",
  "acpr.banque-france.fr",
  "www.economie.gouv.fr",
  "www.fatf-gafi.org",
  "agrasc.gouv.fr",
  "bitcoin.org",
  "ethereum.org",
];

describe("registre des sources", () => {
  it("identifiants uniques, liens https vers des sites officiels, note si pas de lien", () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
    for (const s of SOURCES) {
      if (s.url === null) {
        expect(s.note, s.id).toBeTruthy();
        continue;
      }
      const u = new URL(s.url);
      expect(u.protocol, s.id).toBe("https:");
      expect(HOSTS, s.id).toContain(u.host);
    }
  });

  it("Légifrance : lien vers la version en vigueur (pas de date figée)", () => {
    for (const s of SOURCES)
      if (s.url?.includes("/codes/article_lc/")) expect(s.url, s.id).toMatch(/\/codes\/article_lc\/LEGIARTI\d{12}$/);
  });

  it("chaque terme du lexique cite des sources connues", () => {
    for (const g of GLOSSARY) for (const id of g.sources ?? []) expect(SOURCES_BY_ID[id], `${g.id} → ${id}`).toBeDefined();
  });

  it("chaque source du registre est citée quelque part", () => {
    const used = new Set<string>();
    for (const c of COURSE) {
      for (const r of c.sources ?? []) used.add(r.id);
      for (const t of chapterTexts(c)) for (const x of parseInline(t)) if (x.t === "source") used.add(x.id);
    }
    for (const g of GLOSSARY) for (const id of g.sources ?? []) used.add(id);
    expect(SOURCES.filter((s) => !used.has(s.id)).map((s) => s.id)).toEqual([]);
  });
});
