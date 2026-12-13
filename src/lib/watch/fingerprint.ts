import { formatFr } from "@/lib/amounts";
import type { AddressSummary } from "@/lib/providers/types";

/** Empreinte de l'état d'une adresse : nombre de transactions, dernière activité, soldes. */
export interface WatchState {
  txCount: number | null;
  tokenTransferCount: number | null;
  lastSeen: string | null;
  balances: { asset: string; raw: string; decimals: number }[];
}

export function watchState(s: AddressSummary): WatchState {
  return {
    txCount: s.txCount,
    tokenTransferCount: s.tokenTransferCount,
    lastSeen: s.lastSeen,
    balances: s.balances
      .map((b) => ({ asset: b.asset, raw: b.raw, decimals: b.decimals }))
      .sort((a, b) => a.asset.localeCompare(b.asset)),
  };
}

export const fingerprintOf = (w: WatchState) => JSON.stringify(w);

/** Description lisible du changement entre deux contrôles, ou null si rien n'a bougé. */
export function describeChange(prev: string | null, next: WatchState): string | null {
  if (!prev) return null; // premier contrôle : état de référence
  let old: WatchState;
  try {
    old = JSON.parse(prev) as WatchState;
  } catch {
    return null;
  }
  const parts: string[] = [];
  const dTx =
    (next.txCount ?? 0) - (old.txCount ?? 0) + ((next.tokenTransferCount ?? 0) - (old.tokenTransferCount ?? 0));
  if (dTx > 0) parts.push(`${dTx} nouvelle${dTx > 1 ? "s" : ""} transaction${dTx > 1 ? "s" : ""}`);
  for (const b of next.balances) {
    const o = old.balances.find((x) => x.asset === b.asset);
    if (!o || o.raw !== b.raw)
      parts.push(`solde ${b.asset} : ${o ? formatFr(o.raw, o.decimals) : "0"} → ${formatFr(b.raw, b.decimals)}`);
  }
  for (const o of old.balances)
    if (!next.balances.some((b) => b.asset === o.asset) && o.raw !== "0")
      parts.push(`solde ${o.asset} : ${formatFr(o.raw, o.decimals)} → 0`);
  if (parts.length === 0 && next.lastSeen !== old.lastSeen)
    parts.push(`nouvelle activité le ${next.lastSeen?.replace("T", " ").slice(0, 16)} UTC`);
  return parts.length ? parts.join(" ; ") : null;
}
