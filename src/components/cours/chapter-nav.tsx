"use client";

import Link from "next/link";
import { COURSE } from "@/lib/help/course";
import { cn } from "@/lib/utils";
import { useDone } from "./progress";

/** Sommaire du cours : liste des chapitres, avec ceux déjà terminés. */
export function ChapterNav({ current, compact = false }: { current?: string; compact?: boolean }) {
  const done = useDone();
  return (
    <ol className={cn("space-y-1", compact && "text-sm")}>
      {COURSE.map((c, i) => {
        const on = c.slug === current;
        const ok = done.has(c.slug);
        return (
          <li key={c.slug}>
            <Link
              href={`/cours/${c.slug}`}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors",
                on ? "bg-muted font-medium" : "hover:bg-muted/60",
              )}
            >
              <span
                className={cn(
                  "mono mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px]",
                  ok ? "border-in bg-in text-white" : "border-border text-muted-foreground",
                )}
                aria-label={ok ? "terminé" : undefined}
              >
                {ok ? "✓" : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block">{c.title}</span>
                {!compact && <span className="block text-xs text-muted-foreground">{c.summary}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function ProgressLine() {
  const done = useDone();
  const n = COURSE.filter((c) => done.has(c.slug)).length;
  return (
    <div className="space-y-1">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full bg-in transition-[width]" style={{ width: `${(n / COURSE.length) * 100}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {n} chapitre{n > 1 ? "s" : ""} terminé{n > 1 ? "s" : ""} sur {COURSE.length} (quiz répondu)
      </p>
    </div>
  );
}
