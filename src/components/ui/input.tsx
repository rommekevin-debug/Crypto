import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Classes communes des champs de saisie : contour marqué, fond net, halo de la couleur d'accent au focus. */
export const fieldClass =
  "min-h-12 w-full rounded-lg border-[1.5px] border-foreground/25 bg-card px-3 text-base shadow-[inset_0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/75 hover:border-foreground/45 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

/** Case à cocher ou bouton radio natif : même taille et même couleur d'accent partout (cible élargie par son libellé). */
export const checkClass = "size-5 shrink-0 accent-[var(--primary)]";
