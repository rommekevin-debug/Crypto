"use client";

import Link from "next/link";
import { COURSE, PART_COLOR, PARTS } from "@/lib/help/course";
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
                  ok ? "border-in bg-in text-background" : "border-border text-muted-foreground",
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

/** Sommaire en quatre parties colorées, avec la progression de chacune. */
export function PartsNav() {
  const done = useDone();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PARTS.map((p, pi) => {
        const color = PART_COLOR[p.tone];
        const chapters = p.slugs.map((s) => COURSE.find((c) => c.slug === s)!).filter(Boolean);
        const n = chapters.filter((c) => done.has(c.slug)).length;
        return (
          <section key={p.title} className="overflow-hidden rounded-xl border border-border bg-card" style={{ "--tone": color } as React.CSSProperties}>
            <header className="flex items-center gap-3 border-b border-border px-4 py-3" style={{ background: `color-mix(in srgb, ${color} 9%, transparent)` }}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-background" style={{ background: color }}>
                {pi + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{p.title}</span>
                <span className="block text-xs text-muted-foreground">{p.text}</span>
              </span>
              <span className="mono text-xs font-medium" style={{ color }}>
                {n}/{chapters.length}
              </span>
            </header>
            <ol className="p-1.5">
              {chapters.map((c) => {
                const ok = done.has(c.slug);
                const num = COURSE.indexOf(c) + 1;
                return (
                  <li key={c.slug}>
                    <Link href={`/cours/${c.slug}`} className="flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/60">
                      <span
                        className={cn("mono flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px]", ok ? "text-background" : "border-border text-muted-foreground")}
                        style={ok ? { background: color, borderColor: color } : undefined}
                        aria-label={ok ? "terminé" : undefined}
                      >
                        {ok ? "✓" : num}
                      </span>
                      <span className="min-w-0 flex-1 text-sm">
                        {c.title}
                        <span className="block text-xs text-muted-foreground">{c.minutes} min</span>
                      </span>
                      <span className="text-muted-foreground" aria-hidden>
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
