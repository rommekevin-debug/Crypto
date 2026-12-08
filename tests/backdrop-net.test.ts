import { describe, expect, it } from "vitest";
import { initNet } from "@/components/shell/backdrop-scenes";

describe("réseau vivant de l'accueil", () => {
  for (const [W, H] of [
    [390, 844],
    [1280, 800],
    [1920, 1080],
    [2560, 1440],
  ]) {
    it(`traverse l'écran de gauche à droite, de lien en lien (${W}×${H})`, () => {
      const S = initNet(W, H, 64);
      const first = S.n[S.tr[0]];
      const last = S.n[S.tr[S.tr.length - 1]];
      expect(first.x).toBeLessThan(Math.max(30, W * 0.06));
      expect(last.x).toBeGreaterThan(W - Math.max(30, W * 0.06));
      const links = new Set(S.e.map((e) => `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`));
      for (let i = 1; i < S.tr.length; i++) {
        const [a, b] = [S.tr[i - 1], S.tr[i]];
        expect(links.has(`${Math.min(a, b)}-${Math.max(a, b)}`)).toBe(true);
      }
      expect(S.tr.length).toBeGreaterThan(W > 1000 ? 8 : 3);
      for (const u of S.n) expect(u.y).toBeGreaterThan(64);
    });
  }
});
