import { describe, expect, it } from "vitest";
import { MAX_TRACES, initNet, pickTrace, stepPackets, stepTraces } from "@/components/shell/backdrop-scenes";

/** Hasard reproductible pour les tests. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("réseau vivant de l'accueil", () => {
  for (const [W, H] of [
    [390, 664],
    [390, 844],
    [768, 1024],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    it(`réseau d'un seul tenant (${W}×${H})`, () => {
      const S = initNet(W, H, 64);
      const adj = S.n.map(() => [] as number[]);
      for (const e of S.e) {
        adj[e.a].push(e.b);
        adj[e.b].push(e.a);
      }
      const seen = new Set([0]);
      const todo = [0];
      while (todo.length)
        for (const v of adj[todo.pop()!])
          if (!seen.has(v)) {
            seen.add(v);
            todo.push(v);
          }
      expect(seen.size).toBe(S.n.length);
    });

    it(`parcours au hasard, d'un bord à l'opposé, de lien en lien, jamais deux fois de suite (${W}×${H})`, () => {
      const S = initNet(W, H, 64);
      const links = new Set(S.e.map((e) => `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`));
      const rand = seeded(7);
      const seen = new Set<string>();
      const dirs = new Set<string>();
      let prev = "";
      for (let k = 0; k < 40; k++) {
        const T = pickTrace(S, k * 20, rand, undefined, new Set([prev]));
        expect(T).not.toBeNull();
        if (!T) return;
        const key = T.tr.join(",");
        expect(key).not.toBe(prev);
        prev = key;
        seen.add(key);
        dirs.add(T.dir);
        const first = S.n[T.tr[0]];
        const last = S.n[T.tr[T.tr.length - 1]];
        if (T.dir === "h") {
          expect(first.x).toBeLessThan(W / S.cols);
          expect(last.x).toBeGreaterThan(W - W / S.cols);
        } else {
          expect(first.y).toBeLessThan(64 + (H - 64) / S.rows);
          expect(last.y).toBeGreaterThan(H - (H - 64) / S.rows);
        }
        for (let i = 1; i < T.tr.length; i++) {
          const [a, b] = [T.tr[i - 1], T.tr[i]];
          expect(links.has(`${Math.min(a, b)}-${Math.max(a, b)}`)).toBe(true);
        }
      }
      expect(seen.size).toBeGreaterThan(20);
      expect(dirs).toEqual(new Set(["h", "v"]));
    });

    it(`deux parcours en général, trois au plus, qui se croisent (${W}×${H})`, () => {
      const S = initNet(W, H, 64);
      const rand = seeded(3);
      const count = [0, 0, 0, 0];
      let crossed = 0;
      // Cinq minutes, à 30 images par seconde.
      for (let f = 0; f <= 300 * 30; f++) {
        const t = f / 30;
        stepTraces(S, t, rand);
        const k = S.traces.length;
        expect(k).toBeGreaterThanOrEqual(1);
        expect(k).toBeLessThanOrEqual(MAX_TRACES);
        count[k]++;
        const keys = S.traces.map((T) => T.tr.join(","));
        expect(new Set(keys).size).toBe(k);
        if (new Set(S.traces.map((T) => T.dir)).size === 2) crossed++;
      }
      const total = count.reduce((a, b) => a + b, 0);
      expect((count[2] + count[3]) / total).toBeGreaterThan(0.6);
      expect(count[3]).toBeGreaterThan(0);
      expect(crossed / total).toBeGreaterThan(0.4);
    });
  }
});

describe("trafic de fond du réseau vivant", () => {
  it("des paquets circulent toujours, de lien en lien, en nombre à peu près constant", () => {
    const S = initNet(1280, 800, 64);
    const links = new Set(S.e.map((e) => `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`));
    const want = Math.max(3, Math.round(S.n.length / 4));
    const rand = seeded(11);
    let lit = 0;
    for (let f = 0; f <= 120 * 30; f++) {
      const t = f / 30;
      stepPackets(S, t, rand);
      if (f > 30) expect(S.pk.length).toBeGreaterThanOrEqual(want - 2);
      expect(S.pk.length).toBeLessThanOrEqual(want);
      for (const p of S.pk) {
        expect(links.has(`${Math.min(p.from, p.to)}-${Math.max(p.from, p.to)}`)).toBe(true);
        expect(t).toBeLessThan(p.t0 + p.dur);
      }
    }
    for (const x of S.lit) if (x > 0) lit++;
    expect(lit).toBeGreaterThan(S.n.length / 2);
  });
});
