import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DIAGRAMS } from "@/components/cours/diagrams";
import { buildCoursePdf } from "@/lib/export/course-pdf";
import { LIGHT_PALETTE, standaloneSvg } from "@/lib/export/diagram-palette";
import { COURSE_BY_SLUG, DIAGRAM_IDS } from "@/lib/help/course";
import { isJpeg } from "@/lib/pdf/writer";

const ascii = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join("");
const at = new Date("2026-12-05T10:00:00Z");
/** Plus petit « JPEG » reconnu par la signature (le contenu n'est pas décodé par le générateur). */
const jpeg = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]), width: 1440, height: 760 };

describe("schémas dans le PDF du cours", () => {
  it("la palette d'impression couvre chaque variable du thème utilisée par les schémas", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const root = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")));
    for (const [name, value] of Object.entries(LIGHT_PALETTE)) {
      expect(root, name).toContain(`${name}:`);
      expect(value, name).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("rend chaque schéma en SVG autonome, sans variable CSS restante", () => {
    for (const id of DIAGRAM_IDS) {
      const s = standaloneSvg(renderToStaticMarkup(createElement(DIAGRAMS[id])), 4);
      expect(s, id).not.toBeNull();
      expect(s!.width, id).toBe(1440);
      expect(s!.svg, id).toContain('xmlns="http://www.w3.org/2000/svg"');
    }
  });

  it("insère l'image du schéma à la place de sa légende", () => {
    const c = COURSE_BY_SLUG.blockchain;
    const ids = c.blocks.flatMap((b) => (b.type === "diagram" ? [b.id] : []));
    const s = ascii(
      buildCoursePdf({ chapters: [c], generatedAt: at, diagrams: Object.fromEntries(ids.map((id) => [id, jpeg])) }),
    );
    expect(s).toContain("/Filter /DCTDecode");
    expect(s).toMatch(/\/XObject << \/Im0 \d+ 0 R/);
    expect(s).toContain("/Im0 Do");
    expect(s).not.toContain("(Sch\\351ma");
    // La même image n'est stockée qu'une fois.
    expect(s.split("/Subtype /Image").length - 1).toBe(1);
  });

  it("écrit la légende quand l'image manque ou n'est pas un JPEG", () => {
    const c = COURSE_BY_SLUG.blockchain;
    const bad = { bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]), width: 10, height: 10 };
    expect(isJpeg(bad)).toBe(false);
    const s = ascii(buildCoursePdf({ chapters: [c], generatedAt: at, diagrams: { registre: bad } }));
    expect(s).not.toContain("/DCTDecode");
    expect(s).toContain("(Sch\\351ma");
  });
});
