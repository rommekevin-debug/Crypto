"use client";

import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { useDone } from "@/components/cours/progress";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconEye, IconFolder, IconSearch } from "@/components/ui/icons";
import { looseEnds } from "@/lib/graph/flows";
import { COURSE } from "@/lib/help/course";
import { short } from "@/lib/ui/format";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Pictogramme d'une carte : carré teinté de la couleur de la rubrique. */
function Logo({ icon: I, tone }: { icon: Icon; tone: string }) {
  return (
    <span
      className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border"
      style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, var(--card))`, borderColor: `color-mix(in srgb, ${tone} 30%, transparent)` }}
      aria-hidden
    >
      <I width={20} height={20} strokeWidth={1.7} />
    </span>
  );
}

/** Carte du tableau de bord (2 × 2) : toute la carte est cliquable. */
function Tile({ title, icon, tone, href, n, label, alert, children }: { title: string; icon: Icon; tone: string; href: string; n: ReactNode; label: string; alert?: boolean; children?: ReactNode }) {
  return (
    <Link href={href} className="relative flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/40 sm:p-4">
      <span className="flex items-start justify-between gap-2">
        <Logo icon={icon} tone={tone} />
        {alert && <span className="mt-1 size-2.5 rounded-full bg-destructive" aria-label="Mouvement à lire" />}
      </span>
      <span className="block">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="mt-1 flex items-baseline gap-1.5">
          <span className="display text-[26px] leading-none">{n}</span>
          <span className="text-[11px] leading-tight text-muted-foreground">{label}</span>
        </span>
      </span>
      {children && <span className="block min-w-0 text-xs text-muted-foreground">{children}</span>}
    </Link>
  );
}

export function Dashboard() {
  const { ready, projects, activeId, scratch } = useProjects();
  const done = useDone();
  const project = projects.find((p) => p.id === activeId) ?? scratch;
  const consulted = (project?.addresses ?? []).filter((a) => a.consultations > 0).sort((a, b) => b.lastConsultedAt.localeCompare(a.lastConsultedAt));
  const watched = project?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert);
  const ends = looseEnds(project?.flows ?? []);
  const next = COURSE.find((c) => !done.has(c.slug));
  const pct = Math.round((done.size / COURSE.length) * 100);
  const dash = ready ? undefined : "…";

  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile title="Recherche" icon={IconSearch} tone="var(--etabli)" href="/#recherche" n={dash ?? consulted.length} label="adresse(s) consultée(s)">
        {consulted[0] ? <span className="mono block truncate">{short(consulted[0].address, 6)}</span> : "Collez une adresse"}
      </Tile>
      <Tile
        title="Surveillance"
        icon={IconEye}
        tone="var(--probable)"
        href="/surveillance"
        n={dash ?? watched.length}
        label="surveillée(s)"
        alert={alerts.length > 0}
      >
        {alerts.length ? <span className="font-medium text-destructive">{alerts.length} mouvement(s) à lire</span> : watched.length ? "Rien n'a bougé" : "Aucune adresse"}
      </Tile>
      <Tile title="Dossiers" icon={IconFolder} tone="var(--in)" href={activeId ? "/graphe" : "/dossiers"} n={dash ?? projects.length} label="dossier(s)">
        {ends.length ? `${ends.length} piste(s) à suivre` : `${project?.flows.length ?? 0} flux au graphe`}
      </Tile>
      <Tile title="Cours" icon={IconBook} tone="var(--hypothese)" href={next ? `/cours/${next.slug}` : "/cours"} n={`${done.size}/${COURSE.length}`} label="chapitres">
        <span className="block h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: "var(--hypothese)" }} />
        </span>
      </Tile>
    </div>
  );
}
