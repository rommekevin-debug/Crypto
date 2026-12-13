import type { Chain } from "@/lib/chains/types";
import { stepKey, type TrailItem } from "@/lib/graph/piste";

/**
 * Parcours de navigation de l'onglet (fiches d'adresse ouvertes l'une après l'autre), pour le fil rouge
 * quand l'adresse n'est pas encore dans le graphe. Gardé pour la session seulement, comme l'historique
 * du navigateur : revenir sur une fiche déjà vue coupe la suite, comme un retour en arrière.
 */
const KEY = "kryptoflux-parcours";
const MAX = 30;

export function readTrail(): TrailItem[] {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter((x): x is TrailItem => typeof x?.chain === "string" && typeof x?.address === "string").slice(-MAX)
      : [];
  } catch {
    return [];
  }
}

export function setTrail(list: TrailItem[]): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* stockage indisponible */
  }
}

/**
 * Réinitialisation du fil rouge : date à partir de laquelle les flux du graphe comptent dans la piste,
 * par dossier (« libre » pour la consultation libre). Le graphe et le dossier ne sont pas modifiés.
 */
const SINCE = "kryptoflux-piste-depuis";

function sinceMap(): Record<string, string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SINCE) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function pisteSince(projectId: string | null): string | null {
  return sinceMap()[projectId ?? "libre"] ?? null;
}

export function setPisteSince(projectId: string | null, at: string | null): void {
  const m = sinceMap();
  if (at) m[projectId ?? "libre"] = at;
  else delete m[projectId ?? "libre"];
  try {
    localStorage.setItem(SINCE, JSON.stringify(m));
  } catch {
    /* stockage indisponible */
  }
}

export function pushTrail(chain: Chain, address: string): TrailItem[] {
  const list = readTrail();
  const k = stepKey(chain, address);
  const i = list.findIndex((t) => stepKey(t.chain, t.address) === k);
  const next = (i >= 0 ? list.slice(0, i + 1) : [...list, { chain, address }]).slice(-MAX);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* stockage indisponible : pas de parcours */
  }
  return next;
}
