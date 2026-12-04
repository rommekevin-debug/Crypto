"use client";

import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { useDone } from "@/components/cours/progress";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconEye, IconFolder, IconGraph, IconSearch } from "@/components/ui/icons";
import { addressRef } from "@/lib/chains/detect";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { looseEnds } from "@/lib/graph/flows";
import { COURSE } from "@/lib/help/course";
import { short } from "@/lib/ui/format";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Tuile du tableau de bord : en-tête coloré, contenu, lien d'action. */
function Widget({ title, icon: I, tone, href, cta, children }: { title: string; icon: Icon; tone: string; href: string; cta: string; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-xl border border-border bg-card shadow-card" style={{ "--tone": tone } as React.CSSProperties}>
      <header className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg" style={{ color: tone, background: `color-mix(in srgb, ${tone} 13%, transparent)` }}>
          <I width={17} height={17} />
        </span>
        <h2 className="text-sm font-semibold">{title}</h2>
      </header>
      <div className="flex-1 space-y-2 px-3.5 py-3 text-sm">{children}</div>
      <Link href={href} className="border-t border-border px-3.5 py-2.5 text-[13px] font-medium" style={{ color: tone }}>
        {cta} →
      </Link>
    </section>
  );
}

function Big({ n, label, tone }: { n: number | string; label: string; tone?: string }) {
  return (
    <div>
      <span className="block text-2xl leading-none font-bold tracking-tight" style={tone ? { color: tone } : undefined}>
        {n}
      </span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}

/** Anneau de progression du cours. */
function Ring({ value, total }: { value: number; total: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const p = total ? value / total : 0;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden className="shrink-0">
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--muted)" strokeWidth="6" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke="var(--probable)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`}
        transform="rotate(-90 28 28)"
      />
      <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

export function Dashboard() {
  const { ready, projects, activeId, scratch } = useProjects();
  const done = useDone();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  const active = projects.find((p) => p.id === activeId) ?? null;
  const recent = [...(project?.addresses ?? [])].filter((a) => a.consultations > 0).sort((a, b) => b.lastConsultedAt.localeCompare(a.lastConsultedAt)).slice(0, 3);
  const watched = project?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert);
  const ends = looseEnds(project?.flows ?? []);
  const next = COURSE.find((c) => !done.has(c.slug));
  const nextIndex = next ? COURSE.indexOf(next) + 1 : COURSE.length;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Widget title="Recherche" icon={IconSearch} tone="var(--primary)" href="/recherche" cta="Recherche avancée (plusieurs adresses, transaction)">
        {!ready ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : recent.length === 0 ? (
          <p className="text-muted-foreground">Aucune adresse consultée dans ce dossier. Collez une adresse dans le champ en haut de page.</p>
        ) : (
          <>
            <p className="eyebrow">Dernières adresses consultées</p>
            <ul className="space-y-1.5">
              {recent.map((a) => (
                <li key={`${a.chain}:${a.address}`} className="flex items-center justify-between gap-2">
                  <a href={`/adresse#${addressRef(a.chain, a.address)}`} className="mono truncate font-medium text-primary">
                    {short(a.address, 8)}
                  </a>
                  <span className="shrink-0 text-xs text-muted-foreground">{CHAIN_LABELS[a.chain]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Widget>

      <Widget title="Surveillance" icon={IconEye} tone={alerts.length ? "var(--probable)" : "var(--in)"} href="/surveillance" cta="Gérer les adresses surveillées">
        <div className="flex gap-6">
          <Big n={watched.length} label="adresse(s) surveillée(s)" />
          <Big n={alerts.length} label="mouvement(s) à lire" tone={alerts.length ? "var(--probable)" : undefined} />
        </div>
        {alerts.length > 0 ? (
          <ul className="space-y-1">
            {alerts.slice(0, 2).map((a) => (
              <li key={`${a.chain}:${a.address}`} className="text-xs">
                <span className="mono font-medium">{short(a.address, 6)}</span> — {a.watch?.alert}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            {watched.length ? "Rien n'a bougé depuis le dernier contrôle." : "Surveillez un portefeuille pour être prévenu dès que l'argent bouge."}
          </p>
        )}
      </Widget>

      <Widget title="Dossier et graphe" icon={IconFolder} tone="var(--hypothese)" href={active ? "/graphe" : "/dossiers"} cta={active ? "Ouvrir le graphe" : "Ouvrir ou créer un dossier"}>
        <p className="truncate font-medium">
          {active ? (
            <>
              <span className="mono">{active.procedureNumber}</span> · {active.title}
            </>
          ) : (
            <span className="text-muted-foreground">Aucun dossier ouvert (consultation libre)</span>
          )}
        </p>
        <div className="flex gap-6">
          <Big n={project?.addresses.length ?? 0} label="adresses" />
          <Big n={project?.flows.length ?? 0} label="flux au graphe" />
          <Big n={projects.length} label="dossier(s)" />
        </div>
        {ends.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs">
            <IconGraph width={14} height={14} className="text-primary" />
            {ends.length} piste(s) à suivre : le suivi automatique peut chercher la suite.
          </p>
        )}
      </Widget>

      <Widget title="Cours" icon={IconBook} tone="var(--probable)" href={next ? `/cours/${next.slug}` : "/cours"} cta={next ? "Continuer le cours" : "Revoir le cours"}>
        <div className="flex items-center gap-3">
          <Ring value={done.size} total={COURSE.length} />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {done.size} chapitre(s) sur {COURSE.length}
            </p>
            {next ? (
              <p className="font-medium leading-snug">
                Chapitre {nextIndex} : {next.title}
              </p>
            ) : (
              <p className="font-medium">Cours terminé, bravo.</p>
            )}
          </div>
        </div>
      </Widget>
    </div>
  );
}
