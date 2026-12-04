"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { parseInline } from "@/lib/help/course";
import { GLOSSARY_BY_ID } from "@/lib/help/glossary";

/** Texte sans balisage : la carte est déjà un bouton, elle ne peut pas contenir de bulle du lexique. */
const plain = (s: string) =>
  parseInline(s)
    .map((x) => (x.t === "term" ? x.v || GLOSSARY_BY_ID[x.id]?.term || "" : x.v))
    .join("");

/** Cartes à retourner d'un toucher : le mot au recto, l'explication au verso. */
export function Flashcards({ items }: { items: { front: string; back: string }[] }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  return (
    <section aria-label="Cartes à retourner" className="space-y-2">
      <p className="eyebrow !text-foreground">
        Cartes mémoire · touchez pour retourner ({open.size}/{items.length})
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((c, i) => {
          const on = open.has(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={on}
                className={cn(
                  "flex min-h-28 w-full flex-col justify-center rounded-xl border p-3 text-left transition-colors",
                  on ? "border-primary/40 bg-primary/5 text-[13px] leading-snug" : "accent-line border-transparent text-center text-[15px] font-semibold text-background",
                )}
              >
                {on ? (
                  <span>{plain(c.back)}</span>
                ) : (
                  <span>
                    {c.front}
                    <span className="mt-1 block text-[11px] font-normal opacity-80">↻ voir</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
