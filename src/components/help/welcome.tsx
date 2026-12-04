"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconDoc, IconGraph, IconSearch } from "@/components/ui/icons";
import { ToneLogo } from "@/components/ui/tone-logo";
import { WelcomeLogo } from "./welcome-logo";

/**
 * Message de bienvenue, au tout premier lancement, avant la visite guidée de l'accueil.
 * Affiché une seule fois par appareil ; désactivé pour les navigateurs pilotés par un programme (tests).
 */

export const WELCOME_KEY = "kryptoflux-bienvenue";
export const WELCOME_EVENT = "kryptoflux-bienvenue";

export function welcomeSeen(): boolean {
  try {
    return (
      localStorage.getItem(WELCOME_KEY) === "vue" ||
      (navigator.webdriver &&
        localStorage.getItem("kryptoflux-visite-tests") !== "1")
    );
  } catch {
    return true;
  }
}

const POINTS = [
  {
    icon: IconSearch,
    tone: "var(--etabli)",
    title: "Tracer",
    text: "Collez, photographiez ou scannez une adresse : l'argent est suivi de transaction en transaction.",
  },
  {
    icon: IconGraph,
    tone: "var(--in)",
    title: "Analyser",
    text: "Schéma des flux, plateformes repérées, préjudice chiffré en euros.",
  },
  {
    icon: IconDoc,
    tone: "var(--out)",
    title: "Rédiger",
    text: "Réquisitions et PV pré-remplis, rapport PDF à joindre à la procédure.",
  },
];

export function Welcome() {
  const [open, setOpen] = useState(false);
  const start = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (welcomeSeen()) return;
    const t = setTimeout(() => setOpen(true), 300);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    start.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /** tour = false : l'enquêteur préfère commencer seul, la visite ne s'affichera pas. */
  function close(tour: boolean) {
    try {
      localStorage.setItem(WELCOME_KEY, "vue");
      if (!tour) localStorage.setItem("kryptoflux-visite:accueil", "vue");
    } catch {
      // stockage indisponible : sans conséquence
    }
    setOpen(false);
    window.dispatchEvent(new Event(WELCOME_EVENT));
  }

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgba(10,10,10,0.62)] p-3 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bienvenue-titre"
        className="welcome-in max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
      >
        <div className="border-b border-border bg-background">
          <WelcomeLogo />
        </div>
        <div className="p-4 sm:p-6">
          <h2 id="bienvenue-titre" className="display text-center text-[24px] leading-tight">
            Bienvenue sur Kryptoflux
          </h2>
          <p className="mt-2 text-center text-[15px] leading-snug">
            L&apos;outil des enquêteurs pour{" "}
            <strong>tracer les crypto-actifs</strong>,{" "}
            <strong>analyser les flux</strong> et{" "}
            <strong>préparer les actes de procédure</strong>.
          </p>
          <ul className="mt-3.5 space-y-2.5">
            {POINTS.map((p) => (
              <li key={p.title} className="flex items-start gap-3">
                <ToneLogo icon={p.icon} tone={p.tone} size={34} />
                <span className="min-w-0 text-sm leading-snug">
                  <span className="block font-semibold">{p.title}</span>
                  <span className="text-muted-foreground">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3.5 rounded-lg bg-muted px-3 py-2 text-xs leading-snug text-muted-foreground">
            Aucune connaissance technique requise. Vos dossiers restent dans cet
            appareil.
          </p>
          <div className="mt-4 flex flex-col gap-1.5 sm:flex-row-reverse">
            <button
              ref={start}
              type="button"
              onClick={() => close(true)}
              className="min-h-11 flex-1 rounded-lg bg-foreground px-4 text-sm font-medium text-background"
            >
              Découvrir l&apos;outil (1 min)
            </button>
            <button
              type="button"
              onClick={() => close(false)}
              className="min-h-11 rounded-lg px-4 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              Commencer directement
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
