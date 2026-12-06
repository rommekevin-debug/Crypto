import { cn } from "@/lib/utils";

/**
 * Carte à choisir (une option parmi plusieurs) : la même apparence partout dans le site.
 * Choisie : contour bleu d'accent et fond bleu pâle. Non choisie : carte cliquable ordinaire.
 * Pour basculer entre des vues, utiliser `AnimatedTabs` (pastille bleue), jamais une autre couleur.
 */
export function choiceClass(on: boolean, className?: string) {
  return cn(
    "rounded-xl border text-left transition-[border-color,background-color,scale] duration-150 active:scale-[0.99] motion-reduce:active:scale-100",
    on ? "border-[1.5px] border-primary bg-primary-soft" : "tap-card border-border bg-card hover:border-foreground/40",
    className,
  );
}
