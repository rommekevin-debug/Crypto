"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { useHideOnScroll } from "@/components/shell/nav";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Part du chapitre déjà lue (0 à 1), d'après le défilement de l'article. */
function useReadProgress(targetId: string) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = document.getElementById(targetId);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setP(Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.25) / Math.max(1, total))));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [targetId]);
  return p;
}

/** Section du chapitre en cours de lecture (dernier titre passé sous l'en-tête). */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      let cur = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.3) cur = id;
      }
      setActive(cur);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, [ids]);
  return active;
}

export type TocItem = { id: string; title: string };

/**
 * Aides à la lecture d'un chapitre :
 * - barre fine sous l'en-tête qui avance avec la lecture ;
 * - sur téléphone, bouton « Sections · n min » qui ouvre le sommaire du chapitre en fiche du bas
 *   (section en cours surlignée, un toucher y mène) ;
 * - sur ordinateur, le même sommaire dans la colonne de gauche ({@link ChapterToc}).
 */
export function ReadingAids({ articleId, minutes, toc }: { articleId: string; minutes: number; toc: TocItem[] }) {
  const p = useReadProgress(articleId);
  const hidden = useHideOnScroll();
  const [open, setOpen] = useState(false);
  const active = useActiveSection(toc.map((t) => t.id));
  const left = Math.max(0, Math.ceil(minutes * (1 - p)));
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-14 z-20 h-[3px] bg-transparent" aria-hidden>
        <div
          className="h-full origin-left bg-primary transition-[scale] duration-150 ease-out"
          style={{ scale: `${p} 1` }}
        />
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          "fixed left-3 z-30 flex min-h-11 max-w-[calc(50vw-46px)] items-center gap-1.5 rounded-full border border-border bg-card/95 px-3 text-[13px] font-medium shadow-[var(--shadow)] backdrop-blur transition-[translate,opacity] duration-200 ease-out active:scale-95 sm:hidden",
          "bottom-[calc(env(safe-area-inset-bottom,0px)+26px)]",
          hidden && "pointer-events-none translate-y-[140%] opacity-0",
        )}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M4 6h16M4 12h10M4 18h13" />
        </svg>
        Sections
        <span className="mono truncate text-[11px] text-muted-foreground">{p >= 0.98 ? "lu" : `${left} min`}</span>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} label="Sections du chapitre">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-semibold">Dans ce chapitre</p>
            <SheetClose />
          </div>
          <TocList toc={toc} active={active} onPick={() => setOpen(false)} />
          <p className="mono text-[11px] text-muted-foreground">
            {Math.round(p * 100)} % lu · {p >= 0.98 ? "terminé" : `environ ${left} min restantes`}
          </p>
        </Sheet>
      )}
    </>
  );
}

function TocList({ toc, active, onPick }: { toc: TocItem[]; active: string; onPick?: () => void }) {
  return (
    <ol className="relative space-y-0.5 border-l-2 border-border">
      {toc.map((t) => {
        const on = t.id === active;
        return (
          <li key={t.id} className="relative">
            {on && <span className="absolute top-1 bottom-1 -left-[2px] w-[2px] rounded-full bg-primary" aria-hidden />}
            <a
              href={`#${t.id}`}
              aria-current={on ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById(t.id);
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
                history.replaceState(null, "", `#${t.id}`);
                onPick?.();
              }}
              className={cn(
                "block min-h-10 py-2 pr-2 pl-3.5 text-[13px] leading-snug transition-colors",
                on ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.title}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Sommaire du chapitre dans la colonne de gauche (ordinateur et tablette). */
export function ChapterToc({ toc }: { toc: TocItem[] }) {
  const active = useActiveSection(toc.map((t) => t.id));
  return (
    <div className="space-y-1.5">
      <p className="eyebrow px-2.5">Dans ce chapitre</p>
      <TocList toc={toc} active={active} />
    </div>
  );
}

/**
 * Apparition au défilement : les blocs encore sous l'écran à l'ouverture apparaissent en douceur quand on
 * y arrive. Ceux déjà visibles ne bougent pas (aucun clignotement) ; sans JavaScript, tout reste visible.
 */
export function RevealOnScroll({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-reveal-block]")].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    );
    for (const el of els) el.classList.add("reveal-pending");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("reveal-in");
            e.target.classList.remove("reveal-pending");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    for (const el of els) io.observe(el);
    return () => {
      io.disconnect();
      for (const el of els) el.classList.remove("reveal-pending");
    };
  }, [rootId]);
  return null;
}

/** Carte « Chapitre suivant » : un toucher, ou un glissement vers la gauche, ouvre la suite. */
export function NextChapterCard({
  href,
  eyebrow,
  title,
  color,
}: {
  href: string;
  eyebrow: string;
  title: string;
  color?: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  const [dx, setDx] = useState(0);
  const down = (e: PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
    moved.current = false;
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const x = e.clientX - s.x;
    if (!moved.current && (Math.abs(x) < 10 || Math.abs(x) < Math.abs(e.clientY - s.y))) return;
    moved.current = true;
    setDx(Math.min(0, x));
  };
  const up = () => {
    const go = dx < -70;
    start.current = null;
    setDx(0);
    if (go) router.push(href);
  };
  return (
    <Link
      ref={ref}
      href={href}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => moved.current && e.preventDefault()}
      draggable={false}
      className="tap-card group relative flex touch-pan-y items-center gap-3 overflow-hidden rounded-xl border bg-card p-4 select-none"
      style={{
        translate: dx ? `${dx}px 0` : undefined,
        transition: dx ? "none" : undefined,
        borderColor: color ? `color-mix(in srgb, ${color} 40%, var(--border))` : undefined,
        background: color
          ? `linear-gradient(110deg, var(--card) 40%, color-mix(in srgb, ${color} 12%, var(--card)))`
          : undefined,
      }}
    >
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">{eyebrow}</span>
        <span className="block text-[15px] font-semibold leading-snug">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">Touchez ou glissez vers la gauche</span>
      </span>
      <span
        className="next-nudge flex size-11 shrink-0 items-center justify-center rounded-full text-primary-foreground"
        style={{ background: "var(--primary)" }}
        aria-hidden
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}
