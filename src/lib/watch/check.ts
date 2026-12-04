"use client";

import { addressRef } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import { consult } from "@/lib/local/consult";
import type { ProjectAddress } from "@/lib/local/model";
import { recordWatchCheck } from "@/lib/local/store";
import type { AddressSheet } from "@/lib/service/lookup";
import { describeChange, fingerprintOf, watchState } from "./fingerprint";

/**
 * Contrôle une adresse surveillée : consultation ordinaire (signée, journalisée), puis comparaison avec l'état
 * du contrôle précédent. Renvoie le changement constaté, null si rien n'a bougé, ou une erreur.
 */
export async function checkWatched(
  projectId: string,
  a: Pick<ProjectAddress, "chain" | "address" | "watch">,
): Promise<{ ok: true; change: string | null } | { ok: false; error: string }> {
  const r = await consult<AddressSheet>(
    "/api/adresse/fiche",
    { address: addressRef(a.chain, a.address) },
    { ttlSeconds: 60, chain: a.chain, address: a.address, label: "Surveillance" },
  );
  if (!r.ok) return { ok: false, error: r.error };
  const st = watchState(r.data.summary);
  const change = describeChange(a.watch?.fingerprint ?? null, st);
  await recordWatchCheck(projectId, a.chain as Chain, a.address, fingerprintOf(st), change);
  return { ok: true, change };
}
