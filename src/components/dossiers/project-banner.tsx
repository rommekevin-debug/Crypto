"use client";

import Link from "next/link";
import { useProjects } from "./use-projects";

/** Indique où sont enregistrées les consultations en cours. */
export function ProjectBanner() {
  const { ready, error, projects, activeId } = useProjects();
  if (!ready) return null;
  if (error) return <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error} Les consultations ne seront pas enregistrées.</p>;
  const active = projects.find((p) => p.id === activeId);
  return (
    <Link
      href="/dossiers"
      className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-[13px] transition-colors hover:border-foreground/20"
    >
      <span className={`size-2 shrink-0 rounded-full ${active ? "bg-in shadow-[0_0_0_3px] shadow-in/20" : "bg-muted-foreground/40"}`} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {active ? (
          <>
            <span className="eyebrow block">Dossier ouvert</span>
            <span className="block truncate font-medium">
              <span className="mono">{active.procedureNumber}</span> · {active.title}
            </span>
          </>
        ) : (
          <>
            <span className="eyebrow block">Aucun dossier ouvert</span>
            <span className="block truncate text-muted-foreground">Consultation libre — ouvrir ou créer un dossier</span>
          </>
        )}
      </span>
      <span className="text-muted-foreground" aria-hidden="true">
        ›
      </span>
    </Link>
  );
}
