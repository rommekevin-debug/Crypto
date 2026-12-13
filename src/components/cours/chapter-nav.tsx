"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { COURSE, PART_COLOR, PARTS, partOf } from "@/lib/help/course";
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
                {ok ? <DrawnCheck /> : i + 1}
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

/** Coche qui se dessine (chapitre terminé). */
export function DrawnCheck({ size = 12, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("check-draw", className)}
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
    </svg>
  );
}

/** Anneau de progression : se remplit jusqu'à la part du cours terminée. */
function ProgressRing({ n, total }: { n: number; total: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = total ? n / total : 0;
  return (
    <div
      className="relative size-24 shrink-0"
      role="img"
      aria-label={`${n} chapitre${n > 1 ? "s" : ""} terminé${n > 1 ? "s" : ""} sur ${total}`}
    >
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--in)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none" aria-hidden>
        <span className="display text-[22px] tabular-nums">{Math.round(pct * 100)}%</span>
        <span className="mono mt-1 text-[10px] text-muted-foreground">
          {n}/{total}
        </span>
      </span>
    </div>
  );
}

/**
 * En tête du sommaire : anneau de progression et carte « Reprendre le cours » (prochain chapitre à faire,
 * ou l'évaluation finale quand tout est lu). Progression gardée dans ce navigateur uniquement.
 */
export function CourseHero() {
  const done = useDone();
  const n = COURSE.filter((c) => done.has(c.slug)).length;
  const next = COURSE.find((c) => !done.has(c.slug));
  const part = next ? partOf(next.slug) : null;
  const num = next ? COURSE.indexOf(next) + 1 : 0;
  return (
    <section
      aria-label="Votre progression"
      className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow)] sm:gap-5 sm:p-5"
    >
      <ProgressRing n={n} total={COURSE.length} />
      <div className="min-w-0 flex-1 space-y-2">
        {next ? (
          <>
            <p className="eyebrow">{n === 0 ? "Pour commencer" : "Reprendre le cours"}</p>
            <p className="leading-snug">
              <span className="block text-xs font-semibold" style={{ color: part?.color }}>
                Chapitre {num} · {part?.title}
              </span>
              <span className="block text-[15px] font-semibold">{next.title}</span>
              <span className="block text-xs text-muted-foreground">{next.minutes} min · quiz à la fin</span>
            </p>
            <Link href={`/cours/${next.slug}`} className={buttonVariants({ size: "sm" })}>
              {n === 0 ? "Commencer" : "Continuer"} →
            </Link>
          </>
        ) : (
          <>
            <p className="eyebrow">Cours terminé</p>
            <p className="text-[15px] font-semibold leading-snug">Tous les chapitres sont lus. Vérifiez vos acquis.</p>
            <Link href="/cours/evaluation" className={buttonVariants({ size: "sm" })}>
              Évaluation finale →
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

/**
 * Sommaire en parties colorées, en volets dépliables : on ouvre une partie pour voir ses chapitres.
 * La partie du prochain chapitre à faire est ouverte d'office.
 */
export function PartsNav() {
  const done = useDone();
  const next = COURSE.find((c) => !done.has(c.slug));
  return (
    <ol className="relative">
      {PARTS.map((p, pi) => {
        const color = PART_COLOR[p.tone];
        const chapters = p.slugs.map((s) => COURSE.find((c) => c.slug === s)!).filter(Boolean);
        const n = chapters.filter((c) => done.has(c.slug)).length;
        const minutes = chapters.reduce((m, c) => m + c.minutes, 0);
        const current = !!next && (p.slugs as readonly string[]).includes(next.slug);
        const complete = n === chapters.length;
        const last = pi === PARTS.length - 1;
        return (
          <li key={p.title} className="relative flex gap-3 pb-2.5 last:pb-0">
            {/* Chemin du parcours : un jalon par partie, relié au suivant ; coloré quand la partie est finie. */}
            <span className="relative flex w-6 shrink-0 justify-center" aria-hidden>
              {!last && (
                <span className="absolute top-8 -bottom-1 w-0.5 rounded-full bg-border">
                  <span
                    className="block w-full rounded-full transition-[height] duration-700 ease-out motion-reduce:transition-none"
                    style={{ height: complete ? "100%" : "0%", background: color }}
                  />
                </span>
              )}
              <span
                className={cn(
                  "relative mt-5 flex size-6 items-center justify-center rounded-full border-2 bg-background transition-colors duration-300",
                  current && "path-pulse",
                )}
                style={{
                  borderColor: complete || current ? color : "var(--border)",
                  background: complete ? color : undefined,
                  color: complete ? "var(--background)" : color,
                }}
              >
                {complete ? (
                  <DrawnCheck size={12} />
                ) : current ? (
                  <span className="size-2 rounded-full" style={{ background: color }} />
                ) : null}
              </span>
            </span>
            <details
              key={`${p.title}-${current}`}
              open={current}
              className="volet group min-w-0 flex-1 overflow-hidden rounded-xl border bg-card shadow-[var(--shadow)] transition-[border-color] duration-150 open:shadow-none"
              style={{ borderColor: `color-mix(in srgb, ${color} 35%, var(--border))` }}
            >
              <summary
                className="min-h-16 px-4 py-3 transition-[background-color] duration-150 active:brightness-95"
                style={{ background: `color-mix(in srgb, ${color} 9%, var(--card))` }}
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-background"
                  style={{ background: color }}
                >
                  {pi + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{p.title}</span>
                  <span className="block text-xs text-muted-foreground">{p.text}</span>
                  <span className="mt-1.5 flex items-center gap-2">
                    <span className="h-1 w-20 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${(n / chapters.length) * 100}%`, background: color }}
                      />
                    </span>
                    <span className="mono text-[11px] font-medium" style={{ color }}>
                      {n}/{chapters.length} · {minutes} min
                    </span>
                  </span>
                </span>
              </summary>
              <ol className="border-t border-border p-1.5">
                {chapters.map((c) => {
                  const ok = done.has(c.slug);
                  const num = COURSE.indexOf(c) + 1;
                  const isNext = c.slug === next?.slug;
                  return (
                    <li key={c.slug}>
                      <Link
                        href={`/cours/${c.slug}`}
                        className="flex min-h-12 items-center gap-3 rounded-lg px-2.5 py-2 transition-[background-color,scale] duration-150 hover:bg-muted/60 active:scale-[0.99] active:bg-muted"
                      >
                        <span
                          className={cn(
                            "mono flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px]",
                            ok ? "text-background" : "border-border text-muted-foreground",
                          )}
                          style={ok ? { background: color, borderColor: color } : undefined}
                          aria-label={ok ? "terminé" : undefined}
                        >
                          {ok ? <DrawnCheck /> : num}
                        </span>
                        <span className="min-w-0 flex-1 text-sm">
                          {c.title}
                          <span className="block text-xs text-muted-foreground">
                            {c.minutes} min{isNext ? " · à faire ensuite" : ""}
                          </span>
                        </span>
                        <span className="chevron" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
