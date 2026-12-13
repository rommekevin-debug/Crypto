"use client";

import type { AuditRecord } from "@/lib/audit/record";
import type { Chain } from "@/lib/chains/types";
import { type ApiResult, postJson, postStream } from "@/lib/ui/api";
import { cacheGet, cacheKey, cachePut, recordCacheHit, recordConsultations } from "./store";

interface WithAudit<T> {
  result: T;
  consultations: AuditRecord[];
  raw: Record<string, string>;
}

/**
 * Appel à une route API du site, avec :
 * - cache dans le téléphone (évite de réinterroger les sources) ;
 * - inscription des consultations signées et des réponses brutes dans le dossier actif
 *   (ou dans la « Consultation libre »).
 */
export async function consult<T>(
  endpoint: string,
  body: Record<string, unknown>,
  opts: {
    ttlSeconds: number;
    chain: Chain;
    address: string;
    label: string;
    /** Si présent, la réponse est demandée en flux et chaque événement intermédiaire est transmis ici. */
    onEvent?: (e: { type: string } & Record<string, unknown>) => void;
  },
): Promise<ApiResult<T> & { fromLocalCache?: boolean; storageError?: string }> {
  const key = cacheKey(endpoint, body);
  try {
    const hit = await cacheGet(key);
    if (hit) {
      await recordCacheHit(
        opts.chain,
        opts.address,
        hit.refs,
        `${opts.label} — réponse resservie par le cache du téléphone`,
      );
      return { ok: true, data: hit.result as T, fromLocalCache: true };
    }
  } catch {
    /* stockage local indisponible : on continue sans cache */
  }
  const r = opts.onEvent
    ? await postStream<WithAudit<T>>(endpoint, { ...body, archiveRaw: true, stream: true }, opts.onEvent)
    : await postJson<WithAudit<T>>(endpoint, { ...body, archiveRaw: true });
  if (!r.ok) return r;
  let storageError: string | undefined;
  try {
    await recordConsultations(r.data.consultations, r.data.raw);
    await cachePut(
      key,
      r.data.result,
      r.data.consultations.map((c) => c.id),
      opts.ttlSeconds,
    );
  } catch (e) {
    storageError = e instanceof Error ? e.message : "Enregistrement local impossible.";
  }
  return { ok: true, data: r.data.result, storageError };
}
