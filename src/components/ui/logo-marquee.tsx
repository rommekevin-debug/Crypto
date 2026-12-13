"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Bandeau de logos qui défile en boucle (sur le modèle du composant « logo-cloud-3 » de 21st.dev,
 * réécrit pour Kryptoflux, sans bibliothèque). La liste est écrite deux fois à la suite : quand la piste
 * a parcouru la longueur d'une copie, elle revient au début sans que l'œil le voie. La seconde copie est
 * cachée aux lecteurs d'écran.
 * On peut aussi le faire défiler à la main : glisser du doigt ou à la souris ; le défilement automatique
 * reprend peu après. Pause au survol de la souris. Immobile, sur plusieurs lignes, si l'appareil limite
 * les animations.
 */
export function LogoMarquee({
  items,
  label,
  reverse = false,
  seconds = 36,
  className,
}: {
  items: { key: string; node: ReactNode }[];
  /** Nom de la liste pour les lecteurs d'écran. */
  label: string;
  /** true : défile vers la droite (sinon vers la gauche). */
  reverse?: boolean;
  /** Durée d'un tour complet, en secondes. */
  seconds?: number;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);
  const st = useRef({ x: 0, hover: false, drag: null as null | { id: number; last: number }, resumeAt: 0 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - prev, 100) / 1000;
      prev = now;
      const s = st.current;
      const w = first.current?.offsetWidth ?? 0;
      if (w > 0) {
        if (!s.drag && !s.hover && now >= s.resumeAt) s.x += ((reverse ? 1 : -1) * w * dt) / seconds;
        // Ramène la position dans [-w, 0) : les deux copies identiques rendent le saut invisible.
        s.x = ((s.x % w) - w) % w;
        if (track.current) track.current.style.transform = `translateX(${s.x}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reverse, seconds]);

  const end = (e: React.PointerEvent) => {
    const s = st.current;
    if (s.drag?.id !== e.pointerId) return;
    s.drag = null;
    s.resumeAt = performance.now() + 1200;
  };

  return (
    <div
      className={cn(
        "logo-marquee relative cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing",
        className,
      )}
      onPointerEnter={(e) => e.pointerType === "mouse" && (st.current.hover = true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && (st.current.hover = false)}
      onPointerDown={(e) => {
        st.current.drag = { id: e.pointerId, last: e.clientX };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = st.current.drag;
        if (d?.id !== e.pointerId) return;
        st.current.x += e.clientX - d.last;
        d.last = e.clientX;
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onDragStart={(e) => e.preventDefault()}
    >
      <div ref={track} className="logo-marquee-track flex w-max will-change-transform">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            ref={copy ? undefined : first}
            className="flex shrink-0"
            aria-label={copy ? undefined : label}
            aria-hidden={copy ? true : undefined}
          >
            {items.map((it) => (
              <li key={it.key} className="shrink-0 pr-2">
                {it.node}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
