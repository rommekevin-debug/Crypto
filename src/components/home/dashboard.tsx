"use client";

import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { useDone } from "@/components/cours/progress";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconEye, IconFolder, IconSearch } from "@/components/ui/icons";
import { addressRef } from "@/lib/chains/detect";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { looseEnds } from "@/lib/graph/flows";
import { COURSE } from "@/lib/help/course";
import { short } from "@/lib/ui/format";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Tuile du tableau de bord : pictogramme, chiffre, lien. Sobre : la couleur est réservée aux alertes. */
function Widget({ title, icon: I, href, cta, alert, children }: { title: string; icon: Icon; href: string; cta: string; alert?: boolean; children: ReactNode }) {
  return (
    <section className={`flex flex-col bg-card ${alert ? "shadow-[inset_3px_0_0_var(--probable)]" : ""}`}>
      <header className="flex items-center justify-between px-4 pt-4">
        <h2 className="eyebrow">{title}</h2>
        <I width={20} height={20} strokeWidth={1.4} className="text-muted-foreground" />
      </header>
      <div className="flex-1 space-y-2 px-4 py-3 text-sm">{children}</div>
      <Link href={href} className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[13px] font-medium hover:bg-muted">
        {cta}
        <span aria-hidden>→</span>
      </Link>
    </section>
  );
}

function Big({ n, label, tone }: { n: number | string; label: string; tone?: string }) {
  return (
    <div>
      <span className="display block text-[34px] leading-none" style={tone ? { color: tone } : undefined}>
        {n}
      </span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}

/** Barre de progression du cours. */
function Progress({ value, total }: { value: number; total: number }) {
  const p = total ? value / total : 0;
  return (
    <div className="h-1 w-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label="Progression du cours">
      <div className="h-full bg-foreground" style={{ width: `${Math.round(p * 100)}%` }} />
    </div>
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
    <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
      <Widget title="Recherche" icon={IconSearch} href="/recherche" cta="Recherche avancée">
        {!ready ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : recent.length === 0 ? (
          <p className="text-muted-foreground">Aucune adresse consultée.</p>
        ) : (
          <>
                        <ul className="space-y-1.5">
              {recent.map((a) => (
                <li key={`${a.chain}:${a.address}`} className="flex items-center justify-between gap-2">
                  <a href={`/adresse#${addressRef(a.chain, a.address)}`} className="mono truncate font-medium underline-offset-2 hover:underline">
                    {short(a.address, 8)}
                  </a>
                  <span className="shrink-0 text-xs text-muted-foreground">{CHAIN_LABELS[a.chain]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Widget>

      <Widget title="Surveillance" icon={IconEye} alert={alerts.length > 0} href="/surveillance" cta="Surveillance">
        <div className="flex gap-6">
          <Big n={watched.length} label="surveillée(s)" />
          <Big n={alerts.length} label="à lire" tone={alerts.length ? "var(--probable)" : undefined} />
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
          <p className="text-xs text-muted-foreground">{watched.length ? "Rien n'a bougé." : "Aucune adresse surveillée."}</p>
        )}
      </Widget>

      <Widget title="Dossier et graphe" icon={IconFolder} href={active ? "/graphe" : "/dossiers"} cta={active ? "Ouvrir le graphe" : "Dossiers"}>
        <p className="truncate font-medium">
          {active ? (
            <>
              <span className="mono">{active.procedureNumber}</span> · {active.title}
            </>
          ) : (
            <span className="text-muted-foreground">Consultation libre</span>
          )}
        </p>
        <div className="flex gap-6">
          <Big n={project?.addresses.length ?? 0} label="adresses" />
          <Big n={project?.flows.length ?? 0} label="flux" />
          <Big n={ends.length} label="piste(s) à suivre" />
        </div>
      </Widget>

      <Widget title="Cours" icon={IconBook} href={next ? `/cours/${next.slug}` : "/cours"} cta={next ? "Continuer le cours" : "Revoir le cours"}>
        <Big n={`${done.size}/${COURSE.length}`} label="chapitres lus" />
        <Progress value={done.size} total={COURSE.length} />
        <p className="truncate text-[13px]">{next ? `${nextIndex}. ${next.title}` : "Cours terminé."}</p>
      </Widget>
    </div>
  );
}
