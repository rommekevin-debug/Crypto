import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GLOSSARY, GLOSSARY_BY_ID } from "@/lib/help/glossary";
import { EXAMPLES } from "@/lib/help/examples";
import { detectAddress } from "@/lib/chains/detect";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

describe("aide et lexique", () => {
  it("chaque terme cliquable de l'interface existe dans le lexique", () => {
    const missing: string[] = [];
    for (const f of files(join(__dirname, "..", "src"))) {
      for (const m of readFileSync(f, "utf8").matchAll(/<Term id="([^"]+)"/g))
        if (!GLOSSARY_BY_ID[m[1]]) missing.push(`${f}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });

  it("identifiants uniques, renvois valides, définitions renseignées", () => {
    expect(new Set(GLOSSARY.map((g) => g.id)).size).toBe(GLOSSARY.length);
    for (const g of GLOSSARY) {
      expect(g.short.length).toBeGreaterThan(20);
      for (const s of g.see ?? []) expect(GLOSSARY_BY_ID[s], `${g.id} → ${s}`).toBeDefined();
    }
  });

  it("les adresses d'exemple du tutoriel sont valides", () => {
    for (const e of EXAMPLES) expect(detectAddress(e.address).ok, e.address).toBe(true);
  });
});
