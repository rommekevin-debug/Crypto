"use client";

import type { Chain } from "@/lib/chains/types";

/**
 * Dernières fiches ouvertes (adresses et transactions), proposées sous le champ de recherche.
 * Gardées dans ce navigateur uniquement, comme les dossiers ; jamais envoyées au serveur.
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
const KEY = "kryptoflux:recherches";
/** Ancienne clé (une seule fiche), relue une fois pour ne pas perdre la dernière recherche. */
const OLD_KEY = "kryptoflux:derniere-fiche";
export const RECENT_MAX = 8;

const valid = (v: unknown): v is RecentSheet => {
  const r = v as RecentSheet | null;
  return (
    !!r &&
    (r.kind === "adresse" || r.kind === "transaction") &&
    typeof r.ref === "string" &&
    typeof r.id === "string" &&
    typeof r.at === "string"
  );
};

/** Liste des dernières fiches, la plus récente d'abord. */
export function recentSheets(): RecentSheet[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v: unknown = JSON.parse(raw);
      return Array.isArray(v) ? v.filter(valid).slice(0, RECENT_MAX) : [];
    }
    const old: unknown = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
    return valid(old) ? [old] : [];
  } catch {
    return [];
  }
}

/** Ajoute (ou remonte en tête) une fiche ouverte. */
export function rememberSheet(s: Omit<RecentSheet, "at">): void {
  try {
    const list = [{ ...s, at: new Date().toISOString() }, ...recentSheets().filter((r) => r.ref !== s.ref)].slice(
      0,
      RECENT_MAX,
    );
    localStorage.setItem(KEY, JSON.stringify(list));
    localStorage.removeItem(OLD_KEY);
  } catch {
    /* stockage indisponible (navigation privée) : pas d'historique */
  }
}

/** Efface l'historique des recherches de ce navigateur. */
export function clearRecent(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {
    /* rien à effacer */
  }
}

/** Dernière fiche ouverte. */
export function lastSheet(): RecentSheet | null {
  return recentSheets()[0] ?? null;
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
