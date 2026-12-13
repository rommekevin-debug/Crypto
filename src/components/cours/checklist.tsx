"use client";

import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { DrawnCheck } from "./chapter-nav";
import { Rich } from "./inline";

const KEY = "kryptoflux-cours-memo:";

/**
 * Mémo à cocher pendant l'intervention. Les cases cochées sont gardées dans cet appareil (rien n'est
 * envoyé), pour reprendre la liste sur place ; « Tout décocher » la remet à zéro.
 */
export function Checklist({ title, items }: { title: string; items: string[] }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const id = useId();
  const key = KEY + title;

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const v: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(v))
          setDone(new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < items.length)));
      } catch {
        /* stockage indisponible : liste vide */
      }
    }, 0);
    return () => clearTimeout(t);
  }, [key, items.length]);

  const save = (s: Set<number>) => {
    setDone(s);
    try {
      if (s.size) localStorage.setItem(key, JSON.stringify([...s]));
      else localStorage.removeItem(key);
    } catch {
      /* stockage indisponible : sans conséquence */
    }
  };
  const toggle = (i: number) => {
    const n = new Set(done);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    save(n);
  };
  const pct = items.length ? (done.size / items.length) * 100 : 0;
  const all = done.size === items.length;

  return (
    <section
      aria-labelledby={id}
      className={cn(
        "overflow-hidden rounded-xl border bg-card transition-colors duration-300",
        all ? "border-in/50" : "border-foreground/25",
      )}
    >
      <div className="border-b border-foreground/15 bg-foreground/[0.04] px-4 pt-2.5 pb-2">
        <p id={id} className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span>{title}</span>
          <span className={cn("mono text-xs font-normal", all ? "text-in" : "text-muted-foreground")}>
            {all ? "terminé ✓" : `${done.size}/${items.length}`}
          </span>
        </p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-in transition-[width] duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <ul className="divide-y divide-border">
        {items.map((t, i) => {
          const on = done.has(i);
          return (
            <li key={i}>
              <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40">
                <input type="checkbox" checked={on} onChange={() => toggle(i)} className="peer sr-only" />
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-[background-color,border-color,scale] duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/25 peer-active:scale-90",
                    on ? "border-in bg-in text-background" : "border-foreground/35 bg-card",
                  )}
                  aria-hidden
                >
                  {on && <DrawnCheck size={13} />}
                </span>
                <span
                  className={cn(
                    "transition-colors duration-200",
                    on && "text-muted-foreground line-through decoration-in/60",
                  )}
                >
                  <Rich text={t} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {done.size > 0 && (
        <div className="border-t border-border px-4 py-2 text-right">
          <button
            type="button"
            onClick={() => save(new Set())}
            className="min-h-9 text-xs font-medium text-muted-foreground underline underline-offset-4"
          >
            Tout décocher
          </button>
        </div>
      )}
    </section>
  );
}
