"use client";

import type { Chain } from "@/lib/chains/types";

/**
 * Dernière fiche ouverte (adresse ou transaction), pour « Reprendre où vous en étiez » sur l'accueil.
 * Gardée dans ce navigateur uniquement, comme les dossiers ; jamais envoyée au serveur.
 */
export interface RecentSheet {
  kind: "adresse" | "transaction";
  chain: Chain;
  /** Adresse ou txid. */
  id: string;
  /** Fragment d'URL à rouvrir (après « # »). */
  ref: string;
  at: string;
}
const KEY = "kryptoflux:derniere-fiche";

export function rememberSheet(s: Omit<RecentSheet, "at">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, at: new Date().toISOString() }));
  } catch {
    /* stockage indisponible (navigation privée) : pas de reprise */
  }
}

export function lastSheet(): RecentSheet | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as RecentSheet;
    return v && (v.kind === "adresse" || v.kind === "transaction") && typeof v.ref === "string" && typeof v.id === "string" ? v : null;
  } catch {
    return null;
  }
}

/** « il y a 5 min », « il y a 3 h », « le 29/11 ». */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = new Date(iso);
  return `le ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}
