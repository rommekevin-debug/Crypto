import { isAtLeast } from "@/lib/amounts";
import type { Transfer, TransferPage } from "@/lib/providers/types";

export interface TransferFilter {
  from: string | null; // AAAA-MM-JJ, inclus (UTC)
  to: string | null; // AAAA-MM-JJ, inclus (UTC)
  minAmount: string | null;
}

export interface FilteredResult {
  items: Transfer[];
  nextCursor: string | null;
  scannedPages: number;
  scannedItems: number;
  /** true si la recherche s'est arrêtée à la limite de pages, sans avoir tout parcouru. */
  truncated: boolean;
}

const fromMs = (d: string) => Date.parse(`${d}T00:00:00.000Z`);
const toMsExclusive = (d: string) => Date.parse(`${d}T00:00:00.000Z`) + 86_400_000;

export function matches(t: Transfer, f: TransferFilter): boolean {
  const ts = t.time ? Date.parse(t.time) : null; // null : non confirmée (la plus récente)
  if (f.from && (ts === null ? false : ts < fromMs(f.from))) return false;
  if (f.to && (ts === null || ts >= toMsExclusive(f.to))) return false;
  if (f.minAmount && !isAtLeast(t.raw, t.decimals, f.minAmount)) return false;
  return true;
}

/**
 * Parcourt les pages (ordre antéchronologique) en appliquant les filtres,
 * jusqu'à `wanted` résultats ou `maxPages` pages, pour ménager les limites des API.
 */
export async function collectFiltered(
  fetchPage: (cursor: string | null) => Promise<TransferPage>,
  startCursor: string | null,
  f: TransferFilter,
  opts: {
    wanted: number;
    maxPages: number;
    /** Appelé après chaque page lue, avec les transactions retenues de cette page. */
    onPage?: (p: { page: number; maxPages: number; matched: Transfer[]; scannedItems: number }) => void;
  },
): Promise<FilteredResult> {
  const items: Transfer[] = [];
  let cursor = startCursor;
  let pages = 0;
  let scanned = 0;
  const filtering = !!(f.from || f.to || f.minAmount);

  while (true) {
    const page = await fetchPage(cursor);
    pages++;
    scanned += page.items.length;
    let reachedOlder = false;
    const matched: Transfer[] = [];
    for (const t of page.items) {
      if (f.from && t.time && Date.parse(t.time) < fromMs(f.from)) reachedOlder = true;
      if (matches(t, f)) matched.push(t);
    }
    items.push(...matched);
    opts.onPage?.({ page: pages, maxPages: opts.maxPages, matched, scannedItems: scanned });
    // Une page vide après filtrage par la source (ex. jeton précis) n'est pas la fin de l'historique.
    cursor = reachedOlder ? null : page.nextCursor;
    if (!cursor) return { items, nextCursor: null, scannedPages: pages, scannedItems: scanned, truncated: false };
    if ((!filtering && items.length > 0) || items.length >= opts.wanted) {
      return { items, nextCursor: cursor, scannedPages: pages, scannedItems: scanned, truncated: false };
    }
    if (pages >= opts.maxPages) {
      return { items, nextCursor: cursor, scannedPages: pages, scannedItems: scanned, truncated: true };
    }
  }
}
