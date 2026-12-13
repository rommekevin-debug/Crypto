"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WELCOME_EVENT, WELCOME_KEY, welcomeSeen } from "./welcome";
import { buttonVariants } from "@/components/ui/button";

/**
 * Visite guidée : met en lumière un élément de la page à la fois, avec une bulle d'explication.
 * Affichée une seule fois par page (mémorisée dans l'appareil), relançable depuis l'aide.
 * Désactivée pour les navigateurs pilotés par un programme (tests automatiques).
 */

export interface TourStep {
  /** Sélecteur CSS ; le premier élément visible est retenu (ex. menu ordinateur ou menu téléphone). */
  target: string;
  title: string;
  text: string;
}

const KEY = (id: string) => `kryptoflux-visite:${id}`;
export const TOUR_IDS = ["accueil", "graphe"] as const;

/** Relancer toutes les visites (depuis l'aide). */
export function resetTours() {
  try {
    for (const id of TOUR_IDS) localStorage.removeItem(KEY(id));
    localStorage.removeItem(WELCOME_KEY);
  } catch {
    // stockage indisponible : rien à faire
  }
}

function visible(sel: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

type Box = { top: number; left: number; width: number; height: number };

export function Tour({ id, steps }: { id: (typeof TOUR_IDS)[number]; steps: TourStep[] }) {
  const [active, setActive] = useState<TourStep[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [bubbleH, setBubbleH] = useState(160);

  // Démarrage : une fois par appareil, après l'affichage de la page.
  useEffect(() => {
    let seen = true;
    try {
      seen =
        localStorage.getItem(KEY(id)) === "vue" ||
        (navigator.webdriver && localStorage.getItem("kryptoflux-visite-tests") !== "1");
    } catch {
      seen = true;
    }
    if (seen) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const launch = () => {
      try {
        if (localStorage.getItem(KEY(id)) === "vue") return; // « Commencer directement » dans la bienvenue
      } catch {
        // ignoré
      }
      t = setTimeout(() => {
        const present = steps.filter((s) => visible(s.target));
        if (present.length) setActive(present);
      }, 700);
    };
    // Sur l'accueil, la visite suit le message de bienvenue.
    if (id === "accueil" && !welcomeSeen()) {
      window.addEventListener(WELCOME_EVENT, launch, { once: true });
      return () => {
        window.removeEventListener(WELCOME_EVENT, launch);
        clearTimeout(t);
      };
    }
    launch();
    return () => clearTimeout(t);
  }, [id, steps]);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(KEY(id), "vue");
    } catch {
      // ignoré
    }
    setActive(null);
  }, [id]);

  const step = active?.[i];

  // Mesure de l'élément visé (après défilement), et suivi des redimensionnements.
  useEffect(() => {
    if (!step) return;
    const el = visible(step.target);
    if (!el) return;
    const fixed = getComputedStyle(el).position === "fixed" || !!el.closest("[data-tour-fixed]");
    if (!fixed) el.scrollIntoView({ block: "center", behavior: "smooth" });
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const t = setTimeout(measure, fixed ? 0 : 380);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  useLayoutEffect(() => {
    if (bubble.current) setBubbleH(bubble.current.offsetHeight);
    bubble.current?.focus();
  }, [step, box]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setI((k) => Math.min(k + 1, active.length - 1));
      if (e.key === "ArrowLeft") setI((k) => Math.max(k - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, finish]);

  if (!active || !step) return null;
  const pad = 6;
  const vw = typeof window === "undefined" ? 400 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const w = Math.min(320, vw - 32);
  let top = vh / 2 - bubbleH / 2;
  let left = (vw - w) / 2;
  if (box) {
    const below = box.top + box.height + pad + 12;
    const above = box.top - pad - 12 - bubbleH;
    top = below + bubbleH < vh - 8 ? below : above > 8 ? above : Math.max(8, vh - bubbleH - 8);
    left = Math.min(Math.max(16, box.left + box.width / 2 - w / 2), vw - w - 16);
  }
  const last = i === active.length - 1;

  return createPortal(
    <div className="fixed inset-0 z-[60]" aria-live="polite">
      {/* Voile sombre avec une « découpe » autour de l'élément présenté. */}
      <div
        className="pointer-events-none fixed rounded-xl transition-all duration-300 ease-out motion-reduce:transition-none"
        style={
          box
            ? {
                top: box.top - pad,
                left: box.left - pad,
                width: box.width + 2 * pad,
                height: box.height + 2 * pad,
                boxShadow: "0 0 0 2px var(--background), 0 0 0 9999px rgba(10,10,10,0.62)",
              }
            : { inset: 0, background: "rgba(10,10,10,0.62)" }
        }
      />
      <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />
      <div
        ref={bubble}
        role="dialog"
        aria-modal="true"
        aria-label={`Visite guidée, étape ${i + 1} sur ${active.length}`}
        tabIndex={-1}
        className="fixed rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xl outline-none focus-visible:outline-none transition-[top,left] duration-300 ease-out motion-reduce:transition-none"
        style={{ top, left, width: w, outline: "none" }}
      >
        <p className="eyebrow">
          Visite guidée · {i + 1}/{active.length}
        </p>
        <p className="mt-1 text-[15px] font-semibold">{step.title}</p>
        <p className="mt-1 text-sm leading-snug text-muted-foreground">{step.text}</p>
        <div className="mt-3 flex items-center gap-2">
          <span className="mr-auto flex gap-1" aria-hidden>
            {active.map((_, k) => (
              <span
                key={k}
                className={`h-1.5 rounded-full transition-all ${k === i ? "w-4 bg-foreground" : "w-1.5 bg-border"}`}
              />
            ))}
          </span>
          <button type="button" onClick={finish} className="min-h-9 px-1.5 text-sm text-muted-foreground">
            Passer
          </button>
          {i > 0 && (
            <button
              type="button"
              onClick={() => setI(i - 1)}
              className="min-h-9 rounded-lg border border-border px-2.5 text-sm"
              aria-label="Étape précédente"
            >
              ←
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? finish() : setI(i + 1))}
            className="min-h-9 rounded-lg bg-foreground px-3 text-sm font-medium text-background"
          >
            {last ? "Terminer" : "Suivant"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Bouton de l'aide : relance les visites et revient à l'accueil. */
export function ReplayTour() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        resetTours();
        router.push("/");
      }}
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      Revoir l&apos;accueil et la visite guidée
    </button>
  );
}
