"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EXAMPLES } from "@/lib/help/examples";

const KEY = "traceur.bienvenue.masquee";

/** Carte d'accueil pour une première utilisation (masquable ; le choix est mémorisé dans ce navigateur). */
let hiddenNow = false; // repli si le stockage du navigateur est indisponible
function readHidden(): boolean {
  if (hiddenNow) return true;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false; // stockage indisponible (navigation privée…) : on affiche la carte
  }
}
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function WelcomeCard() {
  // Côté serveur : masquée (évite un écart d'affichage) ; dans le navigateur : selon le choix mémorisé.
  const show = !useSyncExternalStore(subscribe, readHidden, () => true);
  if (!show) return null;
  const hide = () => {
    hiddenNow = true;
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // la carte reste masquée jusqu'au rechargement de la page
    }
    listeners.forEach((l) => l());
  };
  return (
    <section className="relative rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Bienvenue">
      <button
        type="button"
        onClick={hide}
        className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
        aria-label="Ne plus afficher"
        title="Ne plus afficher"
      >
        ✕
      </button>
      <p className="eyebrow">Première utilisation</p>
      <p className="mt-1 pr-8 text-[15px] font-semibold">Aucune connaissance technique requise.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Collez l&apos;adresse donnée par la victime, puis suivez les fonds. Chaque mot souligné en pointillés s&apos;explique d&apos;un toucher.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/aide#tutoriel" className={buttonVariants({ size: "sm" })}>
          Tutoriel en 8 étapes
        </Link>
        <Link href="/cours" className={buttonVariants({ size: "sm", variant: "outline" })}>
          Cours débutant
        </Link>
        <a href={`/adresse#${EXAMPLES[0].address}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
          Essayer avec un exemple
        </a>
      </div>
    </section>
  );
}
