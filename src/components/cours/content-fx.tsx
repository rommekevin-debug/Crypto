"use client";

import { fieldClass } from "@/components/ui/input";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Cas pratique en trois étapes : la situation, la question (avec un brouillon facultatif pour réfléchir
 * avant de voir la réponse ; rien n'est enregistré), puis la réponse. Passage d'une étape à l'autre en
 * glissement ; on peut revenir en arrière.
 */
export function CaseStepper({
  title,
  situation,
  question,
  answer,
}: {
  title: string;
  situation: ReactNode;
  question: ReactNode;
  answer: ReactNode;
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const id = useId();
  const steps = ["La situation", "À vous", "La réponse"];
  const to = (k: number) => {
    setDir(k > step ? 1 : -1);
    setStep(k);
  };
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-xl border border-out/40 bg-card">
      <div className="flex items-center gap-2 border-b border-out/30 bg-out/10 px-4 py-2">
        <p id={id} className="min-w-0 flex-1 text-sm font-semibold">
          Cas pratique · {title}
        </p>
        <ol className="flex items-center gap-1" aria-label={`Étape ${step + 1} sur 3 : ${steps[step]}`}>
          {steps.map((s, k) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => to(k)}
                aria-label={`Étape ${k + 1} : ${s}`}
                aria-current={k === step ? "step" : undefined}
                className="flex size-7 items-center justify-center"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-[width,background-color] duration-300",
                    k === step ? "w-5 bg-out" : k < step ? "w-1.5 bg-out/60" : "w-1.5 bg-foreground/20",
                  )}
                />
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div key={step} className={cn("space-y-3 p-4", dir > 0 ? "step-in-right" : "step-in-left")}>
        <p className="eyebrow" style={{ color: "var(--out)" }}>
          {step + 1}. {steps[step]}
        </p>
        {step === 0 && <p>{situation}</p>}
        {step === 1 && (
          <>
            <p className="font-medium">{question}</p>
            <label className="block text-xs text-muted-foreground">
              Votre réponse (facultatif, pour réfléchir ; rien n&apos;est enregistré)
              <textarea rows={2} className={cn(fieldClass, "min-h-0 mt-1 rounded-md p-2 text-sm text-foreground")} />
            </label>
          </>
        )}
        {step === 2 && (
          <div className="rounded-lg border border-in/40 bg-in/5 p-3">
            <p>{answer}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {step > 0 && (
            <button
              type="button"
              onClick={() => to(step - 1)}
              className="min-h-10 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              ← Retour
            </button>
          )}
          {step < 2 && (
            <button
              type="button"
              onClick={() => to(step + 1)}
              className="min-h-10 rounded-lg border-[1.5px] border-primary/75 bg-card px-3.5 text-sm font-semibold text-primary active:scale-[0.97]"
            >
              {step === 0 ? "Et vous, que faites-vous ? →" : "Voir la réponse →"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

const FIGURE = /^(\D*?)(\d{1,3}(?:[  ]\d{3})+|\d+)(?:,(\d+))?([^]*)$/;

/**
 * Chiffre clé qui défile jusqu'à sa valeur quand il arrive à l'écran. Le texte final est exactement celui
 * du cours (format, unité). Les années (ex. 2009) ne défilent pas : elles apparaissent simplement.
 */
export function KeyFigure({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const m = value.match(FIGURE);
    if (!el || !m) return;
    const [, pre, int, dec = "", post] = m;
    const target = Number(int.replace(/\D/g, "")) + (dec ? Number(`0.${dec}`) : 0);
    const isYear = /^(19|20)\d\d$/.test(int) && !dec && !pre.trim();
    if (
      isYear ||
      target === 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const group = /[  ]/.test(int);
    const fmt = (v: number) => {
      const [a, b] = v.toFixed(dec.length).split(".");
      const ai = group ? a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : a;
      return `${pre}${ai}${b ? `,${b}` : ""}${post}`;
    };
    el.textContent = fmt(0);
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / 1100);
        if (t >= 1) {
          el.textContent = value;
          return;
        }
        el.textContent = fmt(target * (1 - (1 - t) ** 3));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
  }, [value]);
  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden className="tabular-nums">
        {value}
      </span>
    </>
  );
}

/**
 * Schéma agrandissable : « Agrandir » ouvre le schéma en plein écran, avec zoom (boutons + et −,
 * ou pincement) et défilement dans tous les sens. Échap ou ✕ referme.
 */
export function ZoomableFigure({ caption, children }: { caption: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setZoom(1);
          setOpen(true);
        }}
        className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground shadow-sm active:scale-95"
        aria-label={`Agrandir le schéma : ${caption}`}
      >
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
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
        Agrandir
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={caption}
          className="palette-in fixed inset-0 z-[60] flex flex-col bg-card"
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <p className="min-w-0 flex-1 truncate text-sm font-medium">Schéma</p>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
              aria-label="Dézoomer"
              className="flex size-10 items-center justify-center rounded-lg border border-border text-lg"
            >
              −
            </button>
            <span className="mono w-10 text-center text-xs text-muted-foreground">{Math.round(zoom * 100)} %</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(4, z + 0.5))}
              aria-label="Zoomer"
              className="flex size-10 items-center justify-center rounded-lg border border-border text-lg"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="flex size-10 items-center justify-center rounded-lg text-lg text-muted-foreground"
            >
              ✕
            </button>
          </div>
          <div className="dot-grid min-h-0 flex-1 overflow-auto [touch-action:pan-x_pan-y_pinch-zoom]">
            <div
              className="p-4 transition-[width] duration-200 [&_svg]:h-auto [&_svg]:w-full"
              style={{ width: `${zoom * 100}%`, minWidth: "100%" }}
            >
              {children}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
