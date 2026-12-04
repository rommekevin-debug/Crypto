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
  etabli: "Constaté sur la blockchain, issu d'une source officielle, ou validé par l'enquêteur (réquisition…).",
  probable: "Déduit d'une étiquette de provenance non vérifiée ou d'une heuristique : à confirmer.",
  hypothese: "Piste de travail de l'enquêteur, non confirmée.",
};

export const CATEGORY_LABELS: Record<string, string> = {
  plateforme: "Plateforme d'échange",
  sanction: "Sanction",
  arnaque: "Fraude / piratage",
  melangeur: "Mélangeur",
  pont: "Pont entre blockchains",
  echange: "Échange décentralisé",
  jeux: "Jeux d'argent",
  victime: "Victime",
  suspect: "Mis en cause",
  autre: "Autre",
};

/** Accord en nombre : « 1 adresse », « 3 adresses » (0 et 1 au singulier, comme en français). */
export const pl = (n: number, one: string, many: string) => (n > 1 ? many : one);
