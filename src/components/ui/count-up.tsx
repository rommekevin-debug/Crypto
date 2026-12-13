"use client";

import { useEffect, useRef } from "react";
import { formatEurCents } from "@/lib/prices/pairs";
import { cn } from "@/lib/utils";

const fmt = (c: bigint) => (c === BigInt(0) ? "0 €" : formatEurCents(c));
const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Montant en euros qui défile jusqu'à sa valeur (compteur animé), à l'affichage puis à chaque changement.
 * Les lecteurs d'écran lisent directement la valeur finale ; animation coupée si le téléphone limite
 * les animations. Le texte est écrit hors de React pendant l'animation (aucun rendu à chaque image).
 */
export function CountUp({
  cents,
  duration = 900,
  className,
}: {
  cents: bigint;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = Number(cents);
    const start = from.current;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || start === target || !Number.isFinite(target)) {
      el.textContent = fmt(cents);
      from.current = target;
      return;
    }
    let raf = 0;
    let cur = start;
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const t = Math.min(1, (now - t0) / duration);
      if (t >= 1) {
        el.textContent = fmt(cents);
        cur = target;
        from.current = target;
        return;
      }
      cur = Math.round(start + (target - start) * ease(t));
      el.textContent = fmt(BigInt(cur));
      raf = requestAnimationFrame(tick);
    };
    // Le compteur ne part que lorsqu'il est à l'écran (sinon l'animation se jouerait sans être vue).
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") raf = requestAnimationFrame(tick);
    else {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io?.disconnect();
          raf = requestAnimationFrame(tick);
        }
      });
      io.observe(el);
    }
    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      from.current = cur; // une nouvelle valeur repart de ce qui est affiché
    };
  }, [cents, duration]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{fmt(cents)}</span>
      {/* Texte de départ constant : React n'y touche plus, l'effet l'anime jusqu'à la valeur. */}
      <span ref={ref} aria-hidden>
        0 €
      </span>
    </span>
  );
}
