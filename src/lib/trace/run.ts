"use client";

import { addressRef } from "@/lib/chains/detect";
import { consult } from "@/lib/local/consult";
import { addFlows } from "@/lib/local/store";
import type { Transfer } from "@/lib/providers/types";
import type { TransfersResult } from "@/lib/service/lookup";
import { type Arrival, assetIdFor, pickOutgoing, STOP_CATEGORIES, stepFlows } from "./plan";

export interface TraceOptions {
  maxHops: number;
  maxFlows: number;
  maxBranches: number;
}

export interface TraceStop {
  address: string;
  chain: Arrival["chain"];
  hop: number;
  reason: string;
  /** Catégorie d'étiquette à l'origine de l'arrêt (plateforme, mélangeur…), sinon null. */
  category: string | null;
}

export interface TraceReport {
  added: number;
  proposed: number;
  stops: TraceStop[];
  errors: string[];
}

const MAX_PAGES = 3;

/** Charge les transferts de l'adresse depuis le jour d'arrivée des fonds (chaque appel est journalisé dans le dossier). */
async function loadAfter(a: Arrival): Promise<{ items: Transfer[]; labels: TransfersResult["counterpartyLabels"]; partial: boolean } | string> {
  const items: Transfer[] = [];
  const labels: TransfersResult["counterpartyLabels"] = {};
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r: Awaited<ReturnType<typeof consult<TransfersResult>>> = await consult<TransfersResult>(
      "/api/adresse/transactions",
      { address: addressRef(a.chain, a.address), asset: assetIdFor(a.chain, a.asset, a.contract), cursor, from: a.time.slice(0, 10), to: null, minAmount: null },
      { ttlSeconds: 600, chain: a.chain, address: a.address, label: `Suivi automatique (${a.asset})` },
    );
    if (!r.ok) return r.error;
    items.push(...r.data.items);
    Object.assign(labels, r.data.counterpartyLabels);
    cursor = r.data.nextCursor;
    if (!cursor) return { items, labels, partial: false };
  }
  return { items, labels, partial: true };
}

/**
 * Suit les fonds saut par saut à partir d'une arrivée, jusqu'à une plateforme, un point de rupture,
 * des fonds immobiles ou la limite de sauts. Les flux ajoutés au dossier sont tous en « Hypothèse ».
 */
export async function runTrace(start: Arrival, opts: TraceOptions, onProgress: (msg: string) => void, signal?: AbortSignal): Promise<TraceReport> {
  const report: TraceReport = { added: 0, proposed: 0, stops: [], errors: [] };
  const visited = new Set<string>();
  let frontier: Arrival[] = [start];
  for (let hop = 1; hop <= opts.maxHops && frontier.length; hop++) {
    const next: Arrival[] = [];
    for (const a of frontier) {
      if (signal?.aborted) {
        report.errors.push("Suivi interrompu.");
        return report;
      }
      const key = `${a.chain}:${a.address}:${a.contract ?? a.asset}`;
      if (visited.has(key)) continue;
      visited.add(key);
      if (report.proposed >= opts.maxFlows) {
        report.stops.push({ address: a.address, chain: a.chain, hop, reason: "limite du nombre de flux atteinte", category: null });
        continue;
      }
      onProgress(`Saut ${hop} sur ${opts.maxHops} · ${a.address.slice(0, 8)}…`);
      const r = await loadAfter(a);
      if (typeof r === "string") {
        report.errors.push(`${a.address} : ${r}`);
        continue;
      }
      const outs = pickOutgoing(r.items, a, opts.maxBranches);
      if (outs.length === 0) {
        report.stops.push({
          address: a.address,
          chain: a.chain,
          hop,
          reason: r.partial ? "aucune sortie trouvée dans les transactions chargées (adresse très active : vérifiez à la main)" : "aucune sortie après l'arrivée : fonds probablement encore présents",
          category: null,
        });
        continue;
      }
      const { flows, next: arrivals } = stepFlows(outs, a.address, opts.maxBranches);
      const room = Math.max(0, opts.maxFlows - report.proposed);
      const kept = flows.slice(0, room);
      report.proposed += kept.length;
      report.added += await addFlows(kept);
      for (const n of arrivals.slice(0, room)) {
        const stop = (r.labels[n.address] ?? []).find((l) => l.category in STOP_CATEGORIES);
        if (stop) report.stops.push({ address: n.address, chain: n.chain, hop, reason: `${stop.label} — ${STOP_CATEGORIES[stop.category]}`, category: stop.category });
        else if (hop === opts.maxHops) report.stops.push({ address: n.address, chain: n.chain, hop, reason: "limite de sauts atteinte : relancez à partir de ce flux si besoin", category: null });
        else next.push(n);
      }
    }
    frontier = next;
  }
  return report;
}
