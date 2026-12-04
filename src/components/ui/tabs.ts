import { cn } from "@/lib/utils";

/** Barre d'onglets : fond grisé, bordure fine. */
export const tabListClass = "inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-border bg-muted p-1";

/** Onglet : l'onglet actif est plein, de la couleur d'accent ; les autres restent lisibles et réagissent au toucher. */
export function tabClass(on: boolean, className?: string) {
  return cn(
    "min-h-10 shrink-0 rounded-md px-3 text-[13px] whitespace-nowrap transition-[background-color,color,transform,scale] duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100",
    on ? "bg-primary font-semibold text-primary-foreground shadow-sm" : "font-medium text-foreground/80 hover:bg-card hover:text-foreground",
    className,
  );
}
