"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDone } from "@/components/cours/progress";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconEye, IconFolder, IconSearch } from "@/components/ui/icons";
import { type ToneIcon, ToneLogo } from "@/components/ui/tone-logo";
import { looseEnds } from "@/lib/graph/flows";
import { COURSE } from "@/lib/help/course";
import { short, pl } from "@/lib/ui/format";

type Icon = ToneIcon;
const Logo = ToneLogo;

/** Carte du tableau de bord (2 × 2) : toute la carte est cliquable. */
function Tile({
  title,
  icon,
  tone,
  href,
  n,
  label,
  alert,
  children,
}: {
  title: string;
  icon: Icon;
  tone: string;
  href: string;
  n: ReactNode;
  label: string;
  alert?: boolean;
  children?: ReactNode;
}) {
  return (
    <Link href={href} className="tap-card flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:p-4">
      <span className="flex items-start justify-between gap-2">
        <Logo icon={icon} tone={tone} />
        <span className="flex items-center gap-2">
          {alert && <span className="size-2.5 rounded-full bg-destructive" aria-label="Mouvement à lire" />}
          <span className="chevron mt-0.5" aria-hidden />
        </span>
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
  const consulted = (project?.addresses ?? [])
    .filter((a) => a.consultations > 0)
    .sort((a, b) => b.lastConsultedAt.localeCompare(a.lastConsultedAt));
  const watched = project?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert);
  const ends = looseEnds(project?.flows ?? []);
  const next = COURSE.find((c) => !done.has(c.slug));
  const pct = Math.round((done.size / COURSE.length) * 100);
  const dash = ready ? undefined : "…";

  return (
    <div className="grid grid-cols-2 gap-3 desk:grid-cols-4 desk:gap-4" data-tour="tableau">
      <Tile
        title="Recherche"
        icon={IconSearch}
        tone="var(--etabli)"
        href="/#recherche"
        n={dash ?? consulted.length}
        label={pl(consulted.length, "adresse consultée", "adresses consultées")}
      >
        {consulted[0] ? (
          <span className="mono block truncate">{short(consulted[0].address, 6)}</span>
        ) : (
          "Collez une adresse"
        )}
      </Tile>
      <Tile
        title="Surveillance"
        icon={IconEye}
        tone="var(--probable)"
        href="/surveillance"
        n={dash ?? watched.length}
        label={pl(watched.length, "surveillée", "surveillées")}
        alert={alerts.length > 0}
      >
        {alerts.length ? (
          <span className="font-medium text-destructive">
            {alerts.length} {pl(alerts.length, "mouvement", "mouvements")} à lire
          </span>
        ) : watched.length ? (
          "Rien n'a bougé"
        ) : (
          "Aucune adresse"
        )}
      </Tile>
      <Tile
        title="Dossiers"
        icon={IconFolder}
        tone="var(--in)"
        href={activeId ? "/graphe" : "/dossiers"}
        n={dash ?? projects.length}
        label={pl(projects.length, "dossier", "dossiers")}
      >
        {ends.length
          ? `${ends.length} ${pl(ends.length, "piste", "pistes")} à suivre`
          : `${project?.flows.length ?? 0} flux au graphe`}
      </Tile>
      <Tile
        title="Cours"
        icon={IconBook}
        tone="var(--hypothese)"
        href={next ? `/cours/${next.slug}` : "/cours"}
        n={`${done.size}/${COURSE.length}`}
        label="chapitres"
      >
        <span className="block h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: "var(--hypothese)" }} />
        </span>
      </Tile>
    </div>
  );
}
