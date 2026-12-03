"use client";

import Link from "next/link";
import { useProjects } from "./use-projects";

/** Indique où sont enregistrées les consultations en cours. */
export function ProjectBanner() {
  const { ready, error, projects, activeId } = useProjects();
  if (!ready) return null;
  if (error) return <p className="rounded-md border border-destructive p-2 text-xs text-destructive">{error} Les consultations ne seront pas enregistrées.</p>;
  const active = projects.find((p) => p.id === activeId);
  return (
    <Link href="/dossiers" className="block rounded-md border border-border bg-muted/50 px-3 py-2 text-xs">
      {active ? (
        <>
          📁 Dossier <strong>{active.procedureNumber}</strong> — {active.title}
        </>
      ) : (
        <>Consultation à la volée (aucun dossier ouvert) — touchez pour créer ou ouvrir un dossier</>
      )}
    </Link>
  );
}
