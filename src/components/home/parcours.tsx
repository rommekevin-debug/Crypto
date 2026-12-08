"use client";

import Link from "next/link";
import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { ChainIcon } from "@/components/ui/crypto-icon";
import { IconCheck, IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import type { ToneIcon } from "@/components/ui/tone-logo";
import { cn } from "@/lib/utils";

type Step = { title: string; text: string; href: string; link: string; icon: ToneIcon; tone: string; scene: () => ReactNode };

/** Durée d'une étape en lecture automatique (ms), aussi utilisée par la barre de progression (CSS). */
const DUREE = 5200;

/* ---------- Petites scènes animées (décoratives, aria-hidden) ---------- */

function SceneRecherche() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-4">
      <div className="pc-rise flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-[var(--shadow)]">
        <IconSearch width={15} height={15} className="shrink-0 text-muted-foreground" />
        <span className="mono pc-type overflow-hidden text-[12px] whitespace-nowrap">bc1qxy2kgdygjrsqtzq2n0yrf2493p83</span>
        <span className="pc-caret h-4 w-px bg-foreground" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="pc-pop inline-flex items-center gap-1.5 rounded-full bg-in px-2.5 py-1 text-[11px] font-semibold text-background" style={{ "--d": "1.5s" } as CSSProperties}>
          <IconCheck width={12} height={12} strokeWidth={3} />
          <ChainIcon chain="bitcoin" size={14} className="ring-0" />
          Bitcoin reconnu
        </span>
        {["Solde", "Historique", "Étiquettes"].map((t, i) => (
          <span
            key={t}
            className="pc-pop rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium"
            style={{ "--d": `${2 + i * 0.25}s` } as CSSProperties}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function SceneSuivre() {
  const N = [
    { x: 30, y: 60, c: "var(--foreground)" },
    { x: 110, y: 28, c: "var(--out)" },
    { x: 110, y: 94, c: "var(--out)" },
    { x: 190, y: 50, c: "var(--hypothese)" },
    { x: 250, y: 60, c: "var(--in)" },
  ];
  const E: [number, number, string][] = [
    [0, 1, "var(--out)"],
    [0, 2, "var(--out)"],
    [1, 3, "var(--hypothese)"],
    [2, 3, "var(--hypothese)"],
    [3, 4, "var(--in)"],
  ];
  return (
    <svg viewBox="0 0 300 120" className="h-full w-full">
      {E.map(([a, b, c], i) => {
        const A = N[a];
        const B = N[b];
        const mx = (A.x + B.x) / 2;
        return (
          <path
            key={i}
            d={`M${A.x},${A.y} C${mx},${A.y} ${mx},${B.y} ${B.x},${B.y}`}
            fill="none"
            stroke={c}
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            className="pc-draw"
            style={{ "--d": `${0.3 + i * 0.45}s` } as CSSProperties}
          />
        );
      })}
      {N.map((n, i) => (
        <g key={i} className="pc-pop" style={{ "--d": `${i * 0.45}s`, transformOrigin: `${n.x}px ${n.y}px` } as CSSProperties}>
          <circle cx={n.x} cy={n.y} r={i === 4 ? 14 : 9} fill="var(--card)" stroke={n.c} strokeWidth="2.5" />
          <circle cx={n.x} cy={n.y} r={i === 4 ? 6 : 3.5} fill={n.c} />
        </g>
      ))}
      <text x="250" y="96" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--in)" className="pc-pop" style={{ "--d": "2.3s" } as CSSProperties}>
        Plateforme
      </text>
    </svg>
  );
}

function SceneSurveiller() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <span className="pc-radar absolute size-16 rounded-full border-2" style={{ borderColor: "var(--probable)" }} />
      <span className="pc-radar absolute size-16 rounded-full border-2" style={{ borderColor: "var(--probable)", animationDelay: "1.1s" }} />
      <span className="relative flex size-14 items-center justify-center rounded-full border-2 bg-card shadow-[var(--shadow)]" style={{ borderColor: "var(--probable)", color: "var(--probable)" }}>
        <IconEye width={24} height={24} />
      </span>
      <span
        className="pc-slide absolute top-3 right-3 flex items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1.5 text-[11px] font-semibold text-background shadow-[var(--shadow-lg)]"
        style={{ "--d": "1.6s" } as CSSProperties}
      >
        <span className="pc-blink size-2 rounded-full bg-[#f0b429]" />
        Les fonds ont bougé !
      </span>
    </div>
  );
}

function SceneRequerir() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <div className="pc-rise w-36 rotate-[-3deg] rounded-md border border-border bg-card p-2.5 shadow-[var(--shadow-lg)]">
        <p className="text-[9px] font-bold tracking-wide">RÉQUISITION</p>
        {[90, 70, 80, 55].map((w, i) => (
          <span
            key={i}
            className="pc-grow mt-1.5 block h-1.5 origin-left rounded-full bg-muted"
            style={{ width: `${w}%`, "--d": `${0.4 + i * 0.2}s` } as CSSProperties}
          />
        ))}
        <span className="pc-pop mt-2 inline-block rounded bg-[var(--in)] px-1.5 py-0.5 text-[9px] font-bold text-background" style={{ "--d": "1.4s" } as CSSProperties}>
          PDF
        </span>
      </div>
      <span
        className="pc-stamp absolute right-[18%] bottom-4 rounded-md border-[2.5px] px-2 py-0.5 text-[12px] font-black tracking-wider uppercase"
        style={{ borderColor: "var(--primary)", color: "var(--primary)", "--d": "1.9s" } as CSSProperties}
      >
        Prête
      </span>
    </div>
  );
}

/** Le parcours type d'une enquête, de la première adresse à la réquisition. */
const PARCOURS: Step[] = [
  { title: "Coller une adresse", text: "Le réseau est reconnu automatiquement : solde, historique, étiquettes, alertes.", href: "/#recherche", link: "Rechercher", icon: IconSearch, tone: "var(--primary)", scene: SceneRecherche },
  { title: "Suivre l'argent", text: "« Suivre » sur une transaction : l'outil enchaîne les sauts et dessine le graphe.", href: "/graphe", link: "Voir le graphe", icon: IconGraph, tone: "var(--hypothese)", scene: SceneSuivre },
  { title: "Surveiller", text: "Les fonds dorment encore ? Soyez prévenu dès qu'ils bougent.", href: "/surveillance", link: "Surveillance", icon: IconEye, tone: "var(--probable)", scene: SceneSurveiller },
  { title: "Requérir la plateforme", text: "Arrivé chez une plateforme : réquisition pré-remplie, rapport PDF signé.", href: "/requisition", link: "Réquisition", icon: IconShield, tone: "var(--in)", scene: SceneRequerir },
];

const PlayPause = ({ playing }: { playing: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}
  </svg>
);

/**
 * « Comment ça marche » : quatre étapes façon « stories ». Chaque étape joue une courte scène animée
 * (adresse reconnue, graphe qui se dessine, alerte, réquisition tamponnée) ; les barres du haut avancent
 * seules (lecture automatique, en pause hors de l'écran, au survol, au toucher ou avec le bouton),
 * un toucher sur une barre ou un glissé change d'étape. Lecture automatique coupée si le téléphone
 * limite les animations. Écrit pour Kryptoflux, sans dépendance.
 */
export function Parcours() {
  const n = PARCOURS.length;
  const [active, setActive] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    if (root.current) io.observe(root.current);
    return () => {
      mq.removeEventListener("change", sync);
      io.disconnect();
    };
  }, []);

  const playing = visible && !userPaused && !hold && !reduced;
  const go = (i: number) => setActive(((i % n) + n) % n);

  const onDown = (e: PointerEvent) => (swipe.current = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(active + (dx < 0 ? 1 : -1));
  };

  const s = PARCOURS[active];
  const Icon = s.icon;
  const Scene = s.scene;

  return (
    <section
      ref={root}
      aria-labelledby="parcours"
      aria-roledescription="carrousel"
      className="overflow-hidden rounded-xl border border-border bg-card"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
        <div>
          <p className="eyebrow">Comment ça marche</p>
          <h2 id="parcours" className="text-[17px] leading-snug font-semibold">
            De l&apos;adresse à la réquisition, en 4 étapes
          </h2>
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? "Reprendre la lecture automatique" : "Mettre en pause la lecture automatique"}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-[scale] active:scale-95"
          >
            <PlayPause playing={!userPaused} />
          </button>
        )}
      </div>

      <div className="mt-3 flex gap-1.5 px-4 sm:px-5" role="group" aria-label="Choisir une étape">
        {PARCOURS.map((p, i) => (
          <button
            key={p.title}
            type="button"
            onClick={() => go(i)}
            aria-label={`Étape ${i + 1} : ${p.title}`}
            aria-current={i === active ? "step" : undefined}
            className="flex h-6 flex-1 items-center"
          >
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-foreground/12">
              <span
                key={i === active ? `on-${active}` : "off"}
                className={cn("block h-full origin-left rounded-full", i === active && "pc-progress")}
                onAnimationEnd={i === active ? () => go(active + 1) : undefined}
                style={
                  {
                    background: p.tone,
                    transform: i < active || (i === active && reduced) ? "scaleX(1)" : i > active ? "scaleX(0)" : undefined,
                    animationDuration: `${DUREE}ms`,
                    animationPlayState: playing ? "running" : "paused",
                  } as CSSProperties
                }
              />
            </span>
          </button>
        ))}
      </div>

      <div
        className="relative mx-4 mt-2 h-36 touch-pan-y overflow-hidden rounded-lg border select-none sm:mx-5"
        style={{
          borderColor: `color-mix(in srgb, ${s.tone} 30%, var(--border))`,
          background: `radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, ${s.tone} 22%, var(--card)) 0%, color-mix(in srgb, ${s.tone} 6%, var(--card)) 70%)`,
        }}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (swipe.current = null)}
        aria-hidden
      >
        <div key={active} className="pc-scene h-full">
          <Scene />
        </div>
      </div>

      <div key={active} className="pc-text flex items-start gap-3 px-4 pt-4 pb-4 sm:px-5" aria-live="polite">
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-background shadow-[var(--shadow)]"
          style={{ background: s.tone }}
          aria-hidden
        >
          <Icon width={20} height={20} strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow" style={{ color: s.tone }}>
            Étape {active + 1} sur {n}
          </p>
          <h3 className="text-base leading-snug font-semibold">{s.title}</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.text}</p>
          <Link
            href={s.href}
            className="mt-2.5 inline-flex min-h-10 items-center rounded-lg px-3.5 text-[13px] font-semibold text-background shadow-[var(--shadow)] transition-[scale,filter] duration-150 hover:brightness-110 active:scale-[0.97]"
            style={{ background: s.tone }}
          >
            {s.link} →
          </Link>
        </div>
      </div>

      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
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
