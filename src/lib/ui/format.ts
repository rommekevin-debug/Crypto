import { formatFr } from "@/lib/amounts";

/** Date ISO → « 2026-11-29 20:11:35 UTC ». Toujours en UTC, sans conversion locale. */
export function utc(iso: string | null): string {
  if (!iso) return "non confirmée";
  return `${iso.replace("T", " ").slice(0, 19)} UTC`;
}

export function amount(raw: string, decimals: number, asset: string): string {
  return `${formatFr(raw, decimals)} ${asset}`;
}

/** Raccourcit au milieu pour l'affichage mobile ; l'adresse complète reste accessible (title, copie). */
export function short(s: string, keep = 8): string {
  return s.length <= keep * 2 + 1 ? s : `${s.slice(0, keep)}…${s.slice(-keep)}`;
}

export const CERTAINTY_LABELS = {
  etabli: "Établi",
  probable: "Probable",
  hypothese: "Hypothèse",
} as const;
export type CertaintyKey = keyof typeof CERTAINTY_LABELS;

export const CERTAINTY_HELP: Record<CertaintyKey, string> = {
  etabli: "Constaté sur la blockchain.",
  probable: "Déduit d'une étiquette ou d'une heuristique.",
  hypothese: "Ajouté par l'enquêteur.",
};

export const CATEGORY_LABELS: Record<string, string> = {
  plateforme: "Plateforme d'échange",
  sanction: "Sanction",
  arnaque: "Signalement d'arnaque",
  autre: "Autre",
};
