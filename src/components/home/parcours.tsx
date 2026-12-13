"use client";

import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { ChainIcon } from "@/components/ui/crypto-icon";
import { IconCheck, IconEye, IconGraph, IconSearch, IconShield } from "@/components/ui/icons";
import type { ToneIcon } from "@/components/ui/tone-logo";
import { cn } from "@/lib/utils";

type Step = {
  title: string;
  text: string;
  href: string;
  link: string;
  icon: ToneIcon;
  tone: string;
  scene: () => ReactNode;
};

/** Taille de dessin des scènes (px) : chaque scène est mise à l'échelle de sa carte. */
const SCENE_W = 240;
const SCENE_H = 144;

/* ---------- Petites scènes animées (décoratives, aria-hidden) ---------- */

function SceneRecherche() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-4">
      <div className="pc-rise flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-[var(--shadow)]">
        <IconSearch width={15} height={15} className="shrink-0 text-muted-foreground" />
        <span className="mono pc-type overflow-hidden text-[12px] whitespace-nowrap">
          bc1qxy2kgdygjrsqtzq2n0yrf2493p83
        </span>
        <span className="pc-caret h-4 w-px bg-foreground" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className="pc-pop inline-flex items-center gap-1.5 rounded-full bg-in px-2.5 py-1 text-[11px] font-semibold text-background"
          style={{ "--d": "1.5s" } as CSSProperties}
        >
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
        <g
          key={i}
          className="pc-pop"
          style={{ "--d": `${i * 0.45}s`, transformOrigin: `${n.x}px ${n.y}px` } as CSSProperties}
        >
          <circle cx={n.x} cy={n.y} r={i === 4 ? 14 : 9} fill="var(--card)" stroke={n.c} strokeWidth="2.5" />
          <circle cx={n.x} cy={n.y} r={i === 4 ? 6 : 3.5} fill={n.c} />
        </g>
      ))}
      <text
        x="250"
        y="96"
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill="var(--in)"
        className="pc-pop"
        style={{ "--d": "2.3s" } as CSSProperties}
      >
        Plateforme
      </text>
    </svg>
  );
}

function SceneSurveiller() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <span className="pc-radar absolute size-16 rounded-full border-2" style={{ borderColor: "var(--probable)" }} />
      <span
        className="pc-radar absolute size-16 rounded-full border-2"
        style={{ borderColor: "var(--probable)", animationDelay: "1.1s" }}
      />
      <span
        className="relative flex size-14 items-center justify-center rounded-full border-2 bg-card shadow-[var(--shadow)]"
        style={{ borderColor: "var(--probable)", color: "var(--probable)" }}
      >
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
        <span
          className="pc-pop mt-2 inline-block rounded bg-[var(--in)] px-1.5 py-0.5 text-[9px] font-bold text-background"
          style={{ "--d": "1.4s" } as CSSProperties}
        >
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
  {
    title: "Coller une adresse",
    text: "Le réseau est reconnu automatiquement : solde, historique, étiquettes, alertes.",
    href: "/#recherche",
    link: "Rechercher",
    icon: IconSearch,
    tone: "var(--primary)",
    scene: SceneRecherche,
  },
  {
    title: "Suivre l'argent",
    text: "« Suivre » sur une transaction : l'outil enchaîne les sauts et dessine le graphe.",
    href: "/graphe",
    link: "Voir le graphe",
    icon: IconGraph,
    tone: "var(--hypothese)",
    scene: SceneSuivre,
  },
  {
    title: "Surveiller",
    text: "Les fonds dorment encore ? Soyez prévenu dès qu'ils bougent.",
    href: "/surveillance",
    link: "Surveillance",
    icon: IconEye,
    tone: "var(--probable)",
    scene: SceneSurveiller,
  },
  {
    title: "Requérir la plateforme",
    text: "Arrivé chez une plateforme : réquisition pré-remplie, rapport PDF signé.",
    href: "/requisition",
    link: "Réquisition",
    icon: IconShield,
    tone: "var(--in)",
    scene: SceneRequerir,
  },
];

/** Affiche une scène dessinée en SCENE_W × SCENE_H, à la largeur de la carte (agrandie au plus de 1,3 fois, centrée). */
function Fit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(SCENE_W);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const k = Math.min(w / SCENE_W, 1.3);
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ height: SCENE_H * k }}>
      <div
        className="absolute top-0 origin-top-left"
        style={{ left: (w - SCENE_W * k) / 2, width: SCENE_W, height: SCENE_H, transform: `scale(${k})` }}
      >
        {children}
      </div>
    </div>
  );
}

/** Une étape : la scène est figée sur sa dernière image, et se joue au survol (souris), au toucher ou au focus clavier. */
function StepCard({ step, index }: { step: Step; index: number }) {
  const [run, setRun] = useState(0);
  const Icon = step.icon;
  const Scene = step.scene;
  const play = () => setRun((r) => r + 1);
  return (
    <article
      className="flex flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-200 hover:shadow-[var(--shadow)]"
      style={{ borderColor: run ? `color-mix(in srgb, ${step.tone} 45%, var(--border))` : undefined }}
      onPointerEnter={(e) => e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && setRun(0)}
      onPointerDown={(e) => e.pointerType !== "mouse" && play()}
      onFocus={() => !run && play()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setRun(0)}
      aria-labelledby={`parcours-${index}`}
    >
      <div
        className="border-b border-border select-none"
        style={{
          background: `radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, ${step.tone} 22%, var(--card)) 0%, color-mix(in srgb, ${step.tone} 6%, var(--card)) 70%)`,
        }}
        aria-hidden
      >
        <Fit>
          <div key={run} className={cn("h-full", !run && "pc-still")}>
            <Scene />
          </div>
        </Fit>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-background shadow-[var(--shadow)]"
            style={{ background: step.tone }}
            aria-hidden
          >
            <Icon width={16} height={16} strokeWidth={2.2} />
          </span>
          <span className="eyebrow" style={{ color: step.tone }}>
            Étape {index + 1}
          </span>
        </div>
        <h3 id={`parcours-${index}`} className="mt-2 text-[15px] leading-snug font-semibold">
          {step.title}
        </h3>
        <p className="mt-1 mb-3 text-[13px] leading-relaxed text-muted-foreground">{step.text}</p>
        <Link
          href={step.href}
          className="mt-auto inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-center text-[13px] font-semibold text-background shadow-[var(--shadow)] transition-[scale,filter] duration-150 hover:brightness-110 active:scale-[0.97]"
          style={{ background: step.tone }}
        >
          {step.link} →
        </Link>
      </div>
    </article>
  );
}

/**
 * « Comment ça marche » : les quatre étapes d'une enquête en cartes (2 × 2). Chaque carte porte une petite
 * scène animée (adresse reconnue, graphe qui se dessine, alerte, réquisition tamponnée), figée sur sa
 * dernière image, qui se joue au survol de la souris, au toucher sur téléphone ou au focus clavier.
 * Animations coupées si l'appareil les limite. Écrit pour Kryptoflux, sans dépendance.
 */
export function Parcours() {
  return (
    <section aria-labelledby="parcours" className="space-y-3">
      <div>
        <p className="eyebrow">Comment ça marche</p>
        <h2 id="parcours" className="text-[17px] leading-snug font-semibold">
          De l&apos;adresse à la réquisition, en 4 étapes
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {PARCOURS.map((p, i) => (
          <StepCard key={p.title} step={p} index={i} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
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
