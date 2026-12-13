"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useProjects } from "./use-projects";

/**
 * Pastille de l'en-tête : dossier ouvert (où s'enregistrent les consultations), ou « Sans dossier ».
 * Présente sur toutes les pages, elle remplace les bandeaux répétés en haut des pages.
 */
export function ProjectPill() {
  const { ready, error, projects, activeId } = useProjects();
  if (!ready) return null;
  const active = projects.find((p) => p.id === activeId);
  // Le nom accessible commence par le texte visible (commande vocale « toucher Sans dossier »).
  const label = error
    ? `Stockage indisponible : ${error} Les consultations ne seront pas enregistrées.`
    : active
      ? `${active.procedureNumber} : dossier ouvert${active.title ? `, ${active.title}` : ""}. Ouvrir les dossiers`
      : "Sans dossier : consultation libre. Ouvrir ou créer un dossier";
  return (
    <Link
      href="/dossiers"
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 max-w-[11rem] min-w-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors",
        error
          ? "border-destructive/50 text-destructive"
          : "border-border bg-card text-foreground hover:border-foreground/40",
      )}
    >
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          error ? "bg-destructive" : active ? "bg-in shadow-[0_0_0_3px] shadow-in/20" : "bg-muted-foreground/40",
        )}
        aria-hidden="true"
      />
      <span className={cn("truncate", active && !error && "mono")}>
        {error ? "Stockage indisponible" : active ? active.procedureNumber : "Sans dossier"}
      </span>
    </Link>
  );
}
