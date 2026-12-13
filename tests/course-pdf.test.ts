import { describe, expect, it } from "vitest";
import { buildCoursePdf, coursePdfName } from "@/lib/export/course-pdf";
import { COURSE, COURSE_BY_SLUG } from "@/lib/help/course";

const ascii = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join("");
const at = new Date("2026-12-05T10:00:00Z");

describe("export PDF du cours", () => {
  it("produit un PDF valide et déterministe pour un chapitre", () => {
    const c = COURSE_BY_SLUG.cryptomonnaie;
    const a = buildCoursePdf({ chapters: [c], generatedAt: at, origin: "https://exemple.fr" });
    const b = buildCoursePdf({ chapters: [c], generatedAt: at, origin: "https://exemple.fr" });
    expect(a).toEqual(b);
    const s = ascii(a);
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
    // Liens internes vers les définitions, présents dans le catalogue.
    expect(s).toMatch(/\/Dest \/def-blockchain/);
    expect(s).toMatch(/\/Dests << .*\/def-blockchain \[/);
    expect(coursePdfName([c])).toBe("kryptoflux_cours_cryptomonnaie.pdf");
  });

  it("renvoie vers le chapitre en ligne pour les schémas, uniquement en https", () => {
    const s = ascii(
      buildCoursePdf({ chapters: [COURSE_BY_SLUG.blockchain], generatedAt: at, origin: "https://exemple.fr" }),
    );
    expect(s).toContain("(https://exemple.fr/cours/blockchain)");
  });

  it("chaque lien interne mène à un point existant", () => {
    const s = ascii(buildCoursePdf({ chapters: COURSE, generatedAt: at }));
    const dests = new Set([...s.matchAll(/\/Dest \/([A-Za-z0-9-]+)/g)].map((m) => m[1]));
    const dict = s.match(/\/Dests << (.*?) >>/)?.[1] ?? "";
    for (const d of dests) expect(dict).toContain(`/${d} [`);
    expect(dests.size).toBeGreaterThan(20);
    expect(s).toContain("/Outlines");
    // Sans origine https, aucun lien vers le site.
    expect(s).not.toContain("/cours/cryptomonnaie)");
    expect(coursePdfName(COURSE)).toBe("kryptoflux_cours_complet.pdf");
  });

  it("refuse une origine non https", () => {
    const s = ascii(buildCoursePdf({ chapters: [COURSE[0]], generatedAt: at, origin: "http://localhost:3000" }));
    expect(s).not.toContain("localhost");
  });
});
