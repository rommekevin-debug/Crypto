"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/lib/local/model";
import { CHANGE_EVENT, getActiveId, getScratch, listProjects } from "@/lib/local/store";

export interface ProjectsState {
  ready: boolean;
  error: string | null;
  projects: Project[];
  activeId: string | null;
  scratch: Project | null;
}

/** État des dossiers locaux, mis à jour à chaque modification (et entre onglets à la reprise). */
export function useProjects(): ProjectsState {
  const [state, setState] = useState<ProjectsState>({
    ready: false,
    error: null,
    projects: [],
    activeId: null,
    scratch: null,
  });
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [projects, activeId, scratch] = await Promise.all([listProjects(), getActiveId(), getScratch()]);
        if (!cancelled)
          setState({
            ready: true,
            error: null,
            projects: projects.filter((p) => p.kind === "dossier"),
            activeId,
            scratch,
          });
      } catch (e) {
        if (!cancelled)
          setState((s) => ({
            ...s,
            ready: true,
            error: e instanceof Error ? e.message : "Stockage local indisponible.",
          }));
      }
    };
    const t = setTimeout(load, 0);
    window.addEventListener(CHANGE_EVENT, load);
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      clearTimeout(t);
      window.removeEventListener(CHANGE_EVENT, load);
      window.removeEventListener("focus", load);
    };
  }, []);
  return state;
}
