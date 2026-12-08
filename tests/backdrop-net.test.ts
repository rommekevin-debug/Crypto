import { describe, expect, it } from "vitest";
import { initNet, nextTrace } from "@/components/shell/backdrop-scenes";

/** Hasard reproductible pour les tests. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("réseau vivant de l'accueil", () => {
  for (const [W, H] of [
    [390, 844],
    [1280, 800],
    [1920, 1080],
  ]) {
    it(`parcours au hasard, d'un bord à l'opposé, de lien en lien, jamais deux fois de suite (${W}×${H})`, () => {
      const S = initNet(W, H, 64);
      const links = new Set(S.e.map((e) => `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`));
      const rand = seeded(7);
      const seen = new Set<string>();
      const dirs = new Set<string>();
      let prev = "";
      for (let k = 0; k < 40; k++) {
        nextTrace(S, k * 20, rand);
        const key = S.tr.join(",");
        expect(key).not.toBe(prev);
        prev = key;
        seen.add(key);
        dirs.add(S.dir);
        const first = S.n[S.tr[0]];
        const last = S.n[S.tr[S.tr.length - 1]];
        if (S.dir === "h") {
          expect(first.x).toBeLessThan(W / S.cols);
          expect(last.x).toBeGreaterThan(W - W / S.cols);
        } else {
          expect(first.y).toBeLessThan(64 + (H - 64) / S.rows);
          expect(last.y).toBeGreaterThan(H - (H - 64) / S.rows);
        }
        for (let i = 1; i < S.tr.length; i++) {
          const [a, b] = [S.tr[i - 1], S.tr[i]];
          expect(links.has(`${Math.min(a, b)}-${Math.max(a, b)}`)).toBe(true);
        }
      }
      expect(seen.size).toBeGreaterThan(20);
      expect(dirs).toEqual(new Set(["h", "v"]));
    });
  }
});
