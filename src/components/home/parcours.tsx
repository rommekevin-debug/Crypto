"use client";

import Link from "next/link";
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useRef, useState } from "react";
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

/** Pas d'un toucher-glisser : largeur d'une face = un quart de tour. */
const QUART = 90;

/**
 * « Comment ça marche » en carrousel 3D : les quatre étapes sont les faces d'un prisme que l'on fait
 * tourner au doigt (glisser), avec les flèches ou les points ; il tourne sans fin (après la quatrième,
 * la première). Aucun défilement automatique. Inspiré des carrousels 3D de 21st.dev, écrit pour
 * Kryptoflux sans dépendance : rotation CSS (perspective, faces dos masqué), rayon en unités de conteneur.
 */
export function Parcours() {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; angle: number; moved: boolean; id: number } | null>(null);
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const justDragged = useRef(false);
  const n = PARCOURS.length;
  const active = (((-Math.round(angle / QUART)) % n) + n) % n;

  const go = (i: number) => {
    let diff = (((i - active) % n) + n) % n; // chemin le plus court sur l'anneau
    if (diff > n / 2) diff -= n;
    setAngle(Math.round(angle / QUART) * QUART - diff * QUART);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, angle, moved: false, id: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = stage.current;
    if (!d || !el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.moved = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    setAngle(d.angle + (dx / el.clientWidth) * QUART * 1.1);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return;
    const dx = e.clientX - d.x;
    setDragging(false);
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
    // Un petit coup de doigt suffit pour passer à l'étape voisine.
    const steps = Math.abs(dx) > 40 ? Math.max(1, Math.round(Math.abs(dx) / (stage.current?.clientWidth ?? 300))) * Math.sign(dx) : 0;
    setAngle(d.angle + steps * QUART);
  };
  const onClickCapture = (e: MouseEvent) => {
    if (justDragged.current) e.preventDefault();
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
    <section aria-labelledby="parcours" aria-roledescription="carrousel" className="overflow-hidden rounded-xl border border-border bg-card py-4 sm:py-5">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5">
        <h2 id="parcours" className="text-[15px] font-semibold">
          Comment ça marche : le parcours d&apos;une enquête
        </h2>
        <span className="mono shrink-0 text-xs text-muted-foreground" aria-live="polite">
          {active + 1} / {n}
        </span>
      </div>

      <div
        className="mx-auto mt-4 w-[78%] max-w-md [perspective:900px] sm:w-[62%]"
        onKeyDown={onKey}
        tabIndex={0}
        aria-label="Étapes (glissez pour faire tourner, ou utilisez les flèches)"
        role="group"
      >
        <div
          ref={stage}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={onClickCapture}
          className="cursor-grab touch-pan-y select-none [container-type:inline-size] active:cursor-grabbing"
        >
          <div
            className={cn(
              "grid [transform-style:preserve-3d] motion-reduce:transition-none",
              !dragging && "transition-transform duration-700 ease-[cubic-bezier(0.25,1.1,0.4,1)]",
            )}
            style={{ transform: `translateZ(-50cqw) rotateY(${angle}deg)` }}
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
                  className={cn(
                    "relative flex flex-col rounded-xl border p-4 [grid-area:1/1] [backface-visibility:hidden] transition-[opacity,box-shadow] duration-500 motion-reduce:transition-none",
                    on || dragging ? "opacity-100" : "opacity-40",
                    on && !dragging && "shadow-[var(--shadow)]",
                  )}
                  style={{
                    transform: `rotateY(${i * QUART}deg) translateZ(50cqw)`,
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
                    draggable={false}
                    className="mt-3 inline-flex min-h-10 items-center self-start rounded-lg border-[1.5px] px-3.5 text-[13px] font-semibold transition-[background-color,scale] duration-150 active:scale-[0.97]"
                    style={{ color: s.tone, borderColor: `color-mix(in srgb, ${s.tone} 70%, transparent)` }}
                  >
                    {s.link} →
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-4 px-4">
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
