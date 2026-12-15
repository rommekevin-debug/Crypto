"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { drawNet, initNet, type NetState } from "./backdrop-scenes";

/** Opacité du réseau en haut de l'accueil (plus discret sur téléphone). */
const NET = 0.92;
const NET_PHONE = 0.77;

/**
 * Fond animé de l'accueil : le « réseau vivant » derrière le titre (sur téléphone, seulement jusqu'à la liste
 * des blockchains). En défilant vers le bas, il s'efface en fondu (complètement après environ deux tiers d'écran) ; il revient en remontant. Aucun fond sur les autres pages.
 * Environ 30 images par seconde, rien n'est dessiné une fois effacé, image fixe si l'appareil limite les
 * animations, masqué à l'impression.
 */
export function Backdrop() {
  const home = usePathname() === "/";
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = cv.current;
    const el = box.current;
    if (!home || !c || !el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 48rem)");
    const t0 = performance.now();
    let S: NetState | null = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let op = 0;
    let raf = 0;
    let last = 0;

    // Sur téléphone, le réseau reste en haut : il s'arrête juste au-dessus de « Blockchains prises en charge ».
    const cap = () => {
      const end = wide.matches ? null : document.querySelector("[data-net-end]");
      return end ? Math.round(end.getBoundingClientRect().top + window.scrollY - 6) : 0;
    };
    const size = () => {
      const lim = cap();
      el.style.bottom = lim ? "auto" : "";
      el.style.height = lim ? `${lim}px` : "";
      c.style.maskImage = lim ? "linear-gradient(#000 calc(100% - 28px), transparent)" : "";
      const w = el.clientWidth;
      const h = el.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      // Nouveau tirage seulement si la taille change vraiment : la barre d'adresse du téléphone qui se replie ne
      // doit pas redessiner un autre réseau.
      if (!S || w !== W || (lim ? h !== H : Math.abs(h - H) > 150)) S = initNet(w, h, wide.matches ? 64 : 56);
      W = w;
      H = h;
    };
    const paint = (t: number) => {
      const g = c.getContext("2d");
      if (!g || !S || op < 0.01) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      drawNet(g, t, S);
    };
    const fade = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.6)));
      op = (wide.matches ? NET : NET_PHONE) * (1 - p);
      c.style.opacity = String(op);
    };
    const tick = (now: number) => {
      if (now - last >= 32) {
        last = now;
        paint((now - t0) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    const still = () => paint(8);

    size();
    fade();
    const ro = new ResizeObserver(() => {
      size();
      if (reduce) still();
    });
    ro.observe(el);
    // La hauteur du haut de l'accueil peut changer après coup (polices, menu déroulant) : on suit la section.
    const hero = document.querySelector("[data-net-end]")?.closest("section");
    if (hero) ro.observe(hero);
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
  }, [home]);

  if (!home) return null;
  return (
    <div ref={box} aria-hidden className="pointer-events-none fixed inset-0 -z-10 print:hidden">
      <canvas ref={cv} className="absolute inset-0 size-full opacity-0" />
    </div>
  );
}
