"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { DrawnCheck } from "./chapter-nav";

/**
 * Score dans un anneau qui se remplit (et un compteur qui défile). Avec `need`, un repère marque le seuil
 * de réussite ; au-dessus, l'anneau passe au vert et une coche se dessine.
 */
export function ScoreRing({ score, total, need }: { score: number; total: number; need?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setShown(score), 0);
      return () => clearTimeout(t);
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 1000);
      setShown(Math.round(score * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = total ? shown / total : 0;
  const ok = need === undefined ? score === total : score >= need;
  const color = ok ? "var(--in)" : need === undefined ? "var(--primary)" : "var(--probable)";
  const mark = need !== undefined && total ? (need / total) * 360 : null;
  return (
    <div
      className={cn("relative mx-auto size-36", ok && shown === score && "score-glow")}
      role="img"
      aria-label={`Score : ${score} sur ${total}`}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--muted)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
        {mark !== null && (
          <line
            x1="60"
            y1="2"
            x2="60"
            y2="18"
            stroke="var(--foreground)"
            strokeWidth="2.5"
            strokeLinecap="round"
            transform={`rotate(${mark} 60 60)`}
          />
        )}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none" aria-hidden>
        {ok && shown === score && <DrawnCheck size={18} className="mb-1 text-in" />}
        <span className="display text-[30px] tabular-nums">{shown}</span>
        <span className="mono mt-1 text-[11px] text-muted-foreground">sur {total}</span>
      </span>
    </div>
  );
}
