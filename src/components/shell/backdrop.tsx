"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { drawGlobe, drawLedger, initGlobe } from "./backdrop-scenes";

/** Opacités : registre en haut de l'accueil, globe en bas de l'accueil, globe plus discret ailleurs. */
const LEDGER = 0.7;
const LEDGER_PHONE = 0.55;
const GLOBE_HOME = 0.7;
const GLOBE_SITE = 0.3;

/**
 * Fond animé du site, derrière tout le contenu.
 * Accueil : le registre occupe le haut ; en défilant vers le bas, il s'efface en fondu et laisse place au globe.
 * Autres pages : le globe seul, plus estompé.
 * Environ 30 images par seconde ; rien n'est dessiné pour une scène invisible ; image fixe si l'appareil limite
 * les animations ; masqué à l'impression.
 */
export function Backdrop() {
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const ledgerCv = useRef<HTMLCanvasElement>(null);
  const globeCv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const lc = ledgerCv.current;
    const gc = globeCv.current;
    const el = box.current;
    if (!lc || !gc || !el) return;
    const home = pathname === "/";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 48rem)");
    const globe = initGlobe();
    const t0 = performance.now();
    let W = 0;
    let H = 0;
    let dpr = 1;
    let lo = 0;
    let go = 0;
    let raf = 0;
    let last = 0;

    const size = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [lc, gc]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
    };
    const paint = (t: number) => {
      const top = wide.matches ? 76 : 68;
      for (const [c, op, draw] of [
        [lc, lo, (g: CanvasRenderingContext2D) => drawLedger(g, W, H, t, top)],
        [gc, go, (g: CanvasRenderingContext2D) => drawGlobe(g, W, H, t, globe)],
      ] as const) {
        if (op < 0.01) continue;
        const g = c.getContext("2d");
        if (!g) continue;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        draw(g);
      }
    };
    const fade = () => {
      if (home) {
        const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.6)));
        lo = (wide.matches ? LEDGER : LEDGER_PHONE) * (1 - p);
        go = GLOBE_HOME * p;
      } else {
        lo = 0;
        go = GLOBE_SITE;
      }
      lc.style.opacity = String(lo);
      gc.style.opacity = String(go);
    };
    const tick = (now: number) => {
      if (now - last >= 32) {
        last = now;
        paint((now - t0) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };

    size();
    fade();
    const still = () => paint(6);
    const ro = new ResizeObserver(() => {
      size();
      if (reduce) still();
    });
    ro.observe(el);
    const onScroll = () => {
      fade();
      if (reduce) still();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    if (reduce) still();
    else raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return (
    <div ref={box} aria-hidden className="pointer-events-none fixed inset-0 -z-10 print:hidden">
      <canvas ref={ledgerCv} className="absolute inset-0 size-full opacity-0" />
      <canvas ref={globeCv} className="absolute inset-0 size-full opacity-0" />
    </div>
  );
}
