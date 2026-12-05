"use client";

import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import type { ToneIcon } from "@/components/ui/tone-logo";
import { cn } from "@/lib/utils";

type Step = { title: string; text: string; href: string; link: string; icon: ToneIcon; tone: string };

/** Le parcours type d'une enquête, de la première adresse à la réquisition. */
const PARCOURS: Step[] = [
  { title: "Coller une adresse", text: "Le réseau est reconnu tout seul : solde, historique, étiquettes, alertes.", href: "/#recherche", link: "Rechercher", icon: IconSearch, tone: "var(--etabli)" },
  { title: "Suivre l'argent", text: "« Suivre » sur une transaction : l'outil enchaîne les sauts et dessine le graphe.", href: "/graphe", link: "Voir le graphe", icon: IconGraph, tone: "var(--hypothese)" },
  { title: "Surveiller", text: "Les fonds dorment encore ? Soyez prévenu dès qu'ils bougent.", href: "/surveillance", link: "Surveillance", icon: IconEye, tone: "var(--probable)" },
  { title: "Requérir la plateforme", text: "Arrivé chez une plateforme : réquisition pré-remplie, rapport PDF signé.", href: "/requisition", link: "Réquisition", icon: IconShield, tone: "var(--in)" },
];

const Chevron = ({ dir }: { dir: "prev" | "next" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={dir === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

/**
 * « Comment ça marche » en carrousel : quatre fenêtres que l'on fait tourner au doigt (glisser) ou avec
 * les flèches ; après la quatrième, on revient à la première. Aucun défilement automatique.
 */
export function Parcours() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const n = PARCOURS.length;

  const go = (i: number) => {
    const k = (i + n) % n; // tourne : 4 → 1, 1 → 4
    const el = track.current?.children[k] as HTMLElement | undefined;
    if (!el || !track.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current.scrollTo({ left: el.offsetLeft - (track.current.clientWidth - el.clientWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    setActive(k);
  };

  const onScroll = () => {
    const t = track.current;
    if (!t) return;
    const center = t.scrollLeft + t.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    [...t.children].forEach((c, i) => {
      const el = c as HTMLElement;
      const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setActive(best);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  };

  return (
    <section aria-labelledby="parcours" aria-roledescription="carrousel" className="rounded-xl border border-border bg-card py-4 sm:py-5">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5">
        <h2 id="parcours" className="text-[15px] font-semibold">
          Comment ça marche : le parcours d&apos;une enquête
        </h2>
        <span className="mono shrink-0 text-xs text-muted-foreground" aria-live="polite">
          {active + 1} / {n}
        </span>
      </div>

      <div
        ref={track}
        onScroll={onScroll}
        onKeyDown={onKey}
        tabIndex={0}
        aria-label="Étapes (glissez ou utilisez les flèches)"
        className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-1 outline-none [scrollbar-width:none] motion-reduce:scroll-auto sm:px-5 [&::-webkit-scrollbar]:hidden"
      >
        {PARCOURS.map((s, i) => {
          const Icon = s.icon;
          const on = i === active;
          return (
            <article
              key={s.title}
              aria-roledescription="étape"
              aria-label={`Étape ${i + 1} sur ${n} : ${s.title}`}
              aria-hidden={!on}
              onClick={() => !on && go(i)}
              className={cn(
                "relative flex w-[84%] shrink-0 snap-center flex-col rounded-xl border p-4 transition-[transform,opacity,box-shadow] duration-300 ease-out motion-reduce:transition-none sm:w-[70%]",
                on ? "scale-100 opacity-100 shadow-[var(--shadow)]" : "scale-[0.94] cursor-pointer opacity-55",
              )}
              style={{
                borderColor: `color-mix(in srgb, ${s.tone} 35%, var(--border))`,
                background: `linear-gradient(160deg, color-mix(in srgb, ${s.tone} 9%, var(--card)) 0%, var(--card) 60%)`,
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 bg-card"
                  style={{ borderColor: s.tone, color: s.tone }}
                  aria-hidden
                >
                  <Icon width={22} height={22} />
                </span>
                <span className="min-w-0">
                  <span className="eyebrow block" style={{ color: s.tone }}>
                    Étape {i + 1} sur {n}
                  </span>
                  <span className="block text-base font-semibold leading-snug">{s.title}</span>
                </span>
              </div>
              <p className="mt-3 flex-1 text-[13px] leading-relaxed text-muted-foreground">{s.text}</p>
              <Link
                href={s.href}
                tabIndex={on ? 0 : -1}
                className="mt-3 inline-flex min-h-10 items-center self-start rounded-lg border-[1.5px] px-3.5 text-[13px] font-semibold transition-[background-color,scale] duration-150 active:scale-[0.97]"
                style={{ color: s.tone, borderColor: `color-mix(in srgb, ${s.tone} 70%, transparent)` }}
              >
                {s.link} →
              </Link>
            </article>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-center gap-4 px-4">
        <button
          type="button"
          onClick={() => go(active - 1)}
          aria-label="Étape précédente"
          className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-primary/75 bg-card text-primary transition-[background-color,scale] duration-150 hover:bg-primary-soft active:scale-95"
        >
          <Chevron dir="prev" />
        </button>
        <div className="flex items-center gap-1" role="group" aria-label="Choisir une étape">
          {PARCOURS.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => go(i)}
              aria-label={`Étape ${i + 1} : ${s.title}`}
              aria-current={i === active ? "step" : undefined}
              className="flex size-8 items-center justify-center"
            >
              <span
                className={cn("block h-2 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none", i === active ? "w-6 bg-primary" : "w-2 bg-foreground/25")}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(active + 1)}
          aria-label="Étape suivante"
          className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-primary/75 bg-card text-primary transition-[background-color,scale] duration-150 hover:bg-primary-soft active:scale-95"
        >
          <Chevron dir="next" />
        </button>
      </div>

      <p className="mt-3 px-4 text-xs text-muted-foreground sm:px-5">
        Débutant ? Le{" "}
        <Link href="/cours" className="text-primary">
          cours
        </Link>{" "}
        explique tout depuis zéro, et l&apos;
        <Link href="/aide" className="text-primary">
          aide
        </Link>{" "}
        propose un tutoriel pas à pas et un lexique.
      </p>
    </section>
  );
}
