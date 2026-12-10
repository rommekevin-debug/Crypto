import { formatFr } from "@/lib/amounts";

/** Date ISO → « 2026-11-29 20:11:35 UTC ». Toujours en UTC, sans conversion locale. */
export function utc(iso: string | null): string {
  if (!iso) return "non confirmée";
  return `${iso.replace("T", " ").slice(0, 19)} UTC`;
}

const PARIS = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Heure de Paris d'un instant UTC : « 15:32 heure de Paris », ou « 30/11 à 00:32 heure de Paris »
 * quand le jour diffère du jour UTC (heure d'été et d'hiver gérées par le navigateur).
 */
export function paris(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(PARIS.formatToParts(d).map((p) => [p.type, p.value]));
  const hm = `${parts.hour}:${parts.minute}`;
  const sameDay = `${parts.year}-${parts.month}-${parts.day}` === d.toISOString().slice(0, 10);
  return sameDay ? `${hm} heure de Paris` : `${parts.day}/${parts.month} à ${hm} heure de Paris`;
}

/** « 2026-11-29 20:11:35 UTC · 21:11 heure de Paris » : pour l'écran (les exports restent en UTC seul). */
export function utcParis(iso: string | null): string {
  if (!iso) return "non confirmée";
  return `${utc(iso)} · ${paris(iso)}`;
}

/** Heure seule : « 20:11:35 UTC · 21:11 heure de Paris ». */
export function timeUtcParis(iso: string | null): string {
  if (!iso) return "non confirmée";
  return `${iso.slice(11, 19)} UTC · ${paris(iso)}`;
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

/**
 * Nom commercial d'une plateforme pour une réquisition : « Binance 14 » → « Binance », « Kraken: Hot Wallet » → « Kraken »,
 * « Binance Hot Wallet 10 » → « Binance », « Coinbase 10 (relevée sur Ethereum) » → « Coinbase ».
 */
export function platformName(label: string): string {
  return label
    .replace(/\s*\(relevée sur [^)]*\)\s*$/, "")
    .split(/:| — /)[0]
    .replace(/\s+(hot|cold)\s+wallet\b.*$/i, "")
    .replace(/\s+\d+$/, "")
    .trim();
}
