"use client";

import Link from "next/link";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { buttonVariants } from "@/components/ui/button";
import { IconRoute, IconTrash } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { addressRef } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import {
  buildPiste,
  type Piste,
  type PisteStep,
  type StepLabel,
  stepKey,
  stepOf,
  type TrailItem,
} from "@/lib/graph/piste";
import type { KnownLabel } from "@/lib/labels/lookup";
import { pisteSince, pushTrail, setPisteSince, setTrail as saveTrail } from "@/lib/local/trail";
import { postJson } from "@/lib/ui/api";
import { amount, platformName, short } from "@/lib/ui/format";
import { cn } from "@/lib/utils";

/**
 * Fil rouge de l'enquête sur la fiche d'adresse :
 * - bandeau « Piste » (étapes cliquables, toujours visible) ;
 * - panneau détaillé (montants, dates, embranchements), ouvert depuis le bandeau ;
 * - repères « Étape N » / « consultée » dans la liste des transactions.
 */

interface PisteCtx {
  piste: Piste | null;
  consulted: Set<string>;
  open: () => void;
  reset: () => void;
}
const Ctx = createContext<PisteCtx>({ piste: null, consulted: new Set(), open: () => {}, reset: () => {} });

export function PisteProvider({ chain, address, children }: { chain: Chain; address: string; children: ReactNode }) {
  const { ready, projects, activeId, scratch } = useProjects();
  const working = projects.find((p) => p.id === activeId) ?? scratch;
  const [trail, setTrail] = useState<TrailItem[]>([]);
  const [publicLabels, setPublicLabels] = useState<Record<string, StepLabel | null>>({});
  const [panel, setPanel] = useState(false);
  const projectKey = working?.kind === "dossier" ? working.id : null;
  const [since, setSince] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setTrail(pushTrail(chain, address)), 0);
    return () => clearTimeout(t);
  }, [chain, address]);
  useEffect(() => {
    const t = setTimeout(() => setSince(pisteSince(projectKey)), 0);
    return () => clearTimeout(t);
  }, [projectKey]);

  /** Repartir de l'adresse affichée : le graphe et le dossier restent intacts ; « Annuler » rétablit la piste. */
  const reset = () => {
    const prev = { since, trail };
    const restart = (s: string | null, t: TrailItem[]) => {
      setPisteSince(projectKey, s);
      setSince(s);
      saveTrail(t);
      setTrail(t);
    };
    restart(new Date().toISOString(), [{ chain, address }]);
    setPanel(false);
    toast({
      message: "Fil rouge réinitialisé : il repart de cette adresse.",
      action: { label: "Annuler", onClick: () => restart(prev.since, prev.trail) },
    });
  };

  const labelOf = useMemo(() => {
    const mine = new Map<string, StepLabel>();
    for (const a of working?.addresses ?? []) {
      const l = a.labels.find((x) => x.category === "plateforme") ?? a.labels[0];
      if (l) mine.set(stepKey(a.chain, a.address), { label: l.label, category: l.category });
    }
    return (c: Chain, a: string) => mine.get(stepKey(c, a)) ?? publicLabels[stepKey(c, a)] ?? null;
  }, [working, publicLabels]);

  const piste = useMemo(
    () => (ready ? buildPiste(working, chain, address, labelOf, trail, since) : null),
    [ready, working, chain, address, labelOf, trail, since],
  );

  // Étiquettes publiques des étapes (plateformes, etc.), demandées une fois par adresse.
  useEffect(() => {
    const missing = [...(piste?.steps ?? []), ...(piste?.branches ?? [])].filter(
      (s) => !(stepKey(s.chain, s.address) in publicLabels),
    );
    if (!missing.length) return;
    let cancelled = false;
    void postJson<Record<string, KnownLabel[]>>("/api/etiquettes", {
      items: missing.map((s) => ({ chain: s.chain, address: s.address })),
    }).then((r) => {
      if (cancelled) return;
      const next: Record<string, StepLabel | null> = {};
      for (const s of missing) {
        const l = r.ok ? (r.data[`${s.chain}:${s.address}`] ?? []) : [];
        const best = l.find((x) => x.category === "plateforme") ?? l[0];
        next[stepKey(s.chain, s.address)] = best
          ? { label: best.category === "plateforme" ? platformName(best.label) : best.label, category: best.category }
          : null;
      }
      setPublicLabels((p) => ({ ...p, ...next }));
    });
    return () => {
      cancelled = true;
    };
  }, [piste, publicLabels]);

  const consulted = useMemo(
    () => new Set((working?.addresses ?? []).map((a) => stepKey(a.chain, a.address))),
    [working],
  );
  return (
    <Ctx.Provider value={{ piste, consulted, open: () => setPanel(true), reset }}>
      {children}
      {panel && piste && <PistePanel piste={piste} onClose={() => setPanel(false)} />}
    </Ctx.Provider>
  );
}

const TONE: Record<PisteStep["state"], { ring: string; dot: string; text: string; word: string }> = {
  depart: { ring: "border-border bg-muted", dot: "bg-muted-foreground", text: "text-muted-foreground", word: "départ" },
  ici: { ring: "border-primary bg-primary-soft", dot: "bg-primary", text: "text-primary", word: "vous êtes ici" },
  suivie: {
    ring: "border-border bg-muted",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
    word: "consultée",
  },
  "a-suivre": {
    ring: "border-dashed border-probable/70 bg-transparent",
    dot: "bg-probable",
    text: "text-probable",
    word: "à suivre",
  },
  plateforme: { ring: "border-in/60 bg-in/12", dot: "bg-in", text: "text-in", word: "plateforme" },
};

const href = (s: PisteStep) => `/adresse#${addressRef(s.chain, s.address)}`;
const name = (s: PisteStep, keep = 4) => s.label ?? short(s.address, keep);

function Chip({ s }: { s: PisteStep }) {
  const t = TONE[s.state];
  const inner = (
    <>
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-semibold text-primary-foreground",
          t.dot,
        )}
      >
        {s.n}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={cn("max-w-36 truncate text-xs", s.label ? "font-medium" : "font-mono")}>{name(s)}</span>
        <span className={cn("text-[10.5px]", t.text)}>{t.word}</span>
      </span>
    </>
  );
  const cls = cn("flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] py-1 pr-2.5 pl-1", t.ring);
  return s.state === "ici" ? (
    <span className={cls} aria-current="step">
      {inner}
    </span>
  ) : (
    // Lien simple (pas next/link) : la fiche d'adresse se recharge sur le changement d'ancre.
    <a href={href(s)} className={cn(cls, "transition-colors hover:border-primary/60")} title={s.address}>
      {inner}
    </a>
  );
}

/** Bandeau du fil rouge : rien tant que la piste n'a qu'une étape. */
export function PisteBar({ className }: { className?: string }) {
  const { piste, open, reset } = useContext(Ctx);
  const [confirming, setConfirming] = useState(false);
  if (!piste || piste.steps.length < 2) return null;
  const frame = cn(
    "z-10 flex min-h-[3.25rem] items-center gap-1.5 border border-border bg-card/95 px-2 py-1.5 backdrop-blur",
    className,
  );
  if (confirming)
    return (
      <div
        role="alertdialog"
        aria-label="Réinitialiser le fil rouge"
        className={cn(frame, "flex-wrap justify-between gap-y-1")}
      >
        <p className="min-w-0 px-1 text-[13px]">
          <strong>Réinitialiser le fil rouge ?</strong>{" "}
          <span className="text-muted-foreground">Graphe et dossier intacts.</span>
        </p>
        <span className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="min-h-9 rounded-full border border-border px-3 text-xs font-semibold"
          >
            Annuler
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              setConfirming(false);
              reset();
            }}
            className="min-h-9 rounded-full bg-destructive px-3 text-xs font-semibold text-background"
          >
            Réinitialiser
          </button>
        </span>
      </div>
    );
  return (
    <nav aria-label="Piste de l'enquête" className={frame}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={open}
          className="flex min-h-9 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase hover:text-foreground"
          aria-label="Ouvrir le détail de la piste"
        >
          <IconRoute width={15} height={15} /> Piste
        </button>
        {piste.steps.map((s, i) => (
          <span key={s.n} className="flex shrink-0 items-center gap-1.5">
            {i > 0 && (
              <span className="text-muted-foreground" aria-hidden>
                ›
              </span>
            )}
            <Chip s={s} />
          </span>
        ))}
        {piste.branches.length > 0 && (
          <button
            type="button"
            onClick={open}
            className="ml-1 min-h-9 shrink-0 rounded-full border border-dashed border-border px-3 text-xs text-primary"
          >
            +{piste.branches.length} autre{piste.branches.length > 1 ? "s" : ""} piste
            {piste.branches.length > 1 ? "s" : ""}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
        aria-label="Réinitialiser le fil rouge"
        title="Réinitialiser le fil rouge"
      >
        <IconTrash width={17} height={17} />
      </button>
    </nav>
  );
}

function money(s: PisteStep): string | null {
  const f = s.via;
  if (!f) return null;
  const amt = f.raw && f.decimals !== null ? amount(f.raw, f.decimals, f.asset ?? "") : null;
  const when = f.time ? `${f.time.slice(0, 10)} ${f.time.slice(11, 16)} UTC` : null;
  return [amt, when].filter(Boolean).join(" · ") || null;
}

function StepCard({ s }: { s: PisteStep }) {
  const t = TONE[s.state];
  const m = money(s);
  return (
    <li className="relative pb-3 pl-9">
      <span
        className={cn(
          "absolute top-0 left-0 flex size-6 items-center justify-center rounded-full font-mono text-[11px] font-semibold text-primary-foreground",
          t.dot,
        )}
      >
        {s.n}
      </span>
      <div
        className={cn(
          "rounded-lg border-[1.5px] p-2.5",
          s.state === "ici"
            ? "border-primary bg-primary-soft"
            : s.state === "plateforme"
              ? "border-in/60 bg-in/10"
              : "border-border bg-background",
        )}
      >
        <div className="flex items-baseline justify-between gap-2">
          {s.state === "ici" ? (
            <strong className="min-w-0 truncate text-sm">{s.label ?? "Adresse"}</strong>
          ) : (
            <a href={href(s)} className="min-w-0 truncate text-sm font-semibold underline-offset-2 hover:underline">
              {s.label ?? "Adresse"}
            </a>
          )}
          <span className={cn("shrink-0 text-[11px] font-semibold", t.text)}>{t.word}</span>
        </div>
        <p className="font-mono text-xs text-primary" title={s.address}>
          {short(s.address, 6)}
        </p>
        {m && <p className="font-mono text-xs text-muted-foreground">{m}</p>}
        {s.state === "plateforme" && (
          <Link
            href={`/requisition#plateforme:${platformName(s.label ?? "")}:${addressRef(s.chain, s.address)}`}
            className={buttonVariants({ size: "sm", className: "mt-2 min-h-8 rounded-full px-3 text-xs" })}
          >
            Préparer la réquisition →
          </Link>
        )}
      </div>
    </li>
  );
}

function PistePanel({ piste, onClose }: { piste: Piste; onClose: () => void }) {
  return (
    <>
      <div aria-hidden onClick={onClose} className="fixed inset-0 z-40 hidden bg-black/35 sm:block" />
      <Sheet
        onClose={onClose}
        label="Piste de l'enquête"
        className="sm:fixed sm:inset-y-0 sm:right-0 sm:z-50 sm:w-[25rem] sm:overflow-y-auto sm:rounded-none sm:border-y-0 sm:border-r-0"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Piste de l&apos;enquête</h2>
          <SheetClose />
        </div>
        <p className="text-xs text-muted-foreground">
          {piste.source === "graphe"
            ? "D'après les transactions ajoutées au graphe du dossier."
            : "Fiches ouvertes dans cet onglet (adresses pas encore dans le graphe)."}{" "}
          Touchez une étape pour y revenir.
        </p>
        <ol className="relative mt-2 before:absolute before:top-3 before:bottom-6 before:left-3 before:w-0.5 before:bg-border">
          {piste.steps.map((s) => (
            <StepCard key={s.n} s={s} />
          ))}
        </ol>
        {piste.branches.length > 0 && (
          <>
            <h3 className="mt-1 text-[13px] font-medium text-muted-foreground">Autres pistes</h3>
            <ol>
              {piste.branches.map((s) => (
                <StepCard key={s.n} s={s} />
              ))}
            </ol>
          </>
        )}
      </Sheet>
    </>
  );
}

/** Repère d'une contrepartie dans la liste des transactions : étape de la piste, ou adresse déjà consultée. */
export function PisteMark({ chain, address }: { chain: Chain; address: string }) {
  const { piste, consulted } = useContext(Ctx);
  const s = stepOf(piste, chain, address);
  if (s)
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2 py-px text-[11px] font-semibold whitespace-nowrap",
          s.state === "plateforme" ? "border-in/50 text-in" : "border-primary/50 text-primary",
        )}
      >
        Étape {s.n}
      </span>
    );
  if (consulted.has(stepKey(chain, address)))
    return (
      <span className="inline-flex items-center rounded-full border border-in/50 px-2 py-px text-[11px] font-semibold whitespace-nowrap text-in">
        ✓ consultée
      </span>
    );
  return null;
}
