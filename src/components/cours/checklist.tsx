"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Rich } from "./inline";

/** Mémo à cocher pendant l'intervention. Rien n'est enregistré : les cases se vident en quittant la page. */
export function Checklist({ title, items }: { title: string; items: string[] }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const id = useId();
  const toggle = (i: number) =>
    setDone((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  return (
    <section aria-labelledby={id} className="rounded-xl border border-primary/30 bg-card">
      <p id={id} className="flex items-center justify-between gap-2 border-b border-primary/20 bg-primary/5 px-4 py-2 text-sm font-semibold">
        <span>
          <span aria-hidden>✅</span> {title}
        </span>
        <span className="text-xs font-normal text-muted-foreground">
          {done.size}/{items.length}
        </span>
      </p>
      <ul className="divide-y divide-border">
        {items.map((t, i) => (
          <li key={i}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 px-4 py-2.5">
              <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} className="mt-1 size-4 shrink-0 accent-[var(--primary)]" />
              <span className={cn(done.has(i) && "text-muted-foreground line-through")}>
                <Rich text={t} />
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
