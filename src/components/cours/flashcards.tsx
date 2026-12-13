"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { plainText } from "./plain";

/**
 * Cartes mémoire en paquet : une carte à la fois, retournée en 3D d'un toucher (le mot au recto,
 * l'explication au verso) ; on passe à la suivante en la faisant glisser sur le côté, ou avec les flèches.
 * Les cartes déjà vues sont comptées. Inspiré des « flip cards » et « swipe decks » de 21st.dev, écrit pour
 * Kryptoflux sans dépendance. Animation coupée si le téléphone limite les animations.
 */
export function Flashcards({ items }: { items: { front: string; back: string }[] }) {
  const n = items.length;
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<0 | 1 | -1>(0);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const go = (dir: 1 | -1) => {
    if (leaving) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const done = () => {
      setI((k) => (k + dir + n) % n);
      setFlipped(false);
      setLeaving(0);
      setDx(0);
    };
    if (reduce) return done();
    setLeaving(dir);
    setTimeout(done, 220);
  };
  const flip = () => {
    setFlipped((f) => !f);
    setSeen((s) => new Set(s).add(i));
  };

  const down = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(x) < 10 || Math.abs(x) < Math.abs(e.clientY - d.y)) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDx(x);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return flip();
    if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1);
    else setDx(0);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      flip();
    } else return;
  };

  const c = items[i];
  const x = leaving ? leaving * -420 : dx;
  return (
    <section aria-label="Cartes mémoire" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow !text-foreground">Cartes mémoire · touchez pour retourner</p>
        <p className="mono text-[11px] text-muted-foreground" aria-live="polite">
          {i + 1} / {n} · {seen.size} vue{seen.size > 1 ? "s" : ""}
        </p>
      </div>
      <div className="relative mx-auto max-w-sm pb-3">
        {/* Paquet : deux cartes dessous pour donner l'épaisseur. */}
        {n > 1 && (
          <span className="absolute inset-x-5 top-3 bottom-0 rounded-2xl border border-border bg-muted" aria-hidden />
        )}
        {n > 2 && (
          <span
            className="absolute inset-x-2.5 top-1.5 bottom-1.5 rounded-2xl border border-border bg-card"
            aria-hidden
          />
        )}
        <div
          role="button"
          tabIndex={0}
          aria-label={
            flipped
              ? `Explication : ${plainText(c.back)}. Touchez pour revoir le mot.`
              : `${c.front}. Touchez pour voir l'explication.`
          }
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            drag.current = null;
            setDx(0);
          }}
          onKeyDown={onKey}
          className="relative h-52 cursor-pointer touch-pan-y select-none [perspective:1100px] outline-none focus-visible:ring-4 focus-visible:ring-primary/30 rounded-2xl"
          style={{
            translate: `${x}px 0`,
            rotate: `${x / 25}deg`,
            opacity: leaving ? 0 : 1 - Math.min(0.5, Math.abs(dx) / 500),
            transition:
              dx && !leaving ? "none" : "translate 220ms ease-out, rotate 220ms ease-out, opacity 220ms ease-out",
          }}
        >
          <div
            className="relative size-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.25,0.5,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
            style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
          >
            <div className="accent-line absolute inset-0 flex flex-col items-center justify-center rounded-2xl p-5 text-center text-background [backface-visibility:hidden] shadow-[var(--shadow)]">
              <span className="text-xl font-semibold leading-snug">{c.front}</span>
              <span className="mt-3 flex items-center gap-1.5 text-[11px] opacity-80">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" />
                </svg>
                retourner
              </span>
            </div>
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto rounded-2xl border border-primary/30 bg-card p-5 text-center text-[14px] leading-relaxed [backface-visibility:hidden] [transform:rotateY(180deg)] shadow-[var(--shadow)]">
              {plainText(c.back)}
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Carte précédente"
          className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-primary/75 bg-card text-primary active:scale-95"
        >
          ←
        </button>
        <div className="flex gap-1" aria-hidden>
          {items.map((_, k) => (
            <span
              key={k}
              className={cn(
                "h-1.5 rounded-full transition-[width,background-color] duration-300",
                k === i ? "w-5 bg-primary" : seen.has(k) ? "w-1.5 bg-primary/45" : "w-1.5 bg-foreground/20",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Carte suivante"
          className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-primary/75 bg-card text-primary active:scale-95"
        >
          →
        </button>
      </div>
    </section>
  );
}
