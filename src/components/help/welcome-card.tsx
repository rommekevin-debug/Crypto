"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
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
    <section className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm" aria-label="Bienvenue">
      <p className="text-base font-semibold">Première utilisation ?</p>
      <p className="mt-1">
        Cet outil suit l&apos;argent d&apos;une adresse de cryptomonnaie à l&apos;autre, à partir des registres publics. Aucune connaissance
        technique n&apos;est requise : chaque mot souligné en pointillés s&apos;explique d&apos;un toucher.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/aide#tutoriel" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground">
          Tutoriel en 8 étapes
        </Link>
        <a href={`/adresse#${EXAMPLES[0].address}`} className="inline-flex min-h-11 items-center rounded-md border border-border bg-background px-4">
          Essayer avec un exemple
        </a>
        <button type="button" onClick={hide} className="min-h-11 px-3 text-muted-foreground underline">
          Ne plus afficher
        </button>
      </div>
    </section>
  );
}
