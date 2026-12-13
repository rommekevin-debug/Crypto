import "server-only";
import type { Chain } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import type { KnownLabel } from "@/lib/labels/lookup";
import {
  digest,
  findCodes,
  platformKey,
  platformLabel,
  type PlatformsManifest,
  platformsManifestSchema,
  shardName,
  split,
} from "./format";

/**
 * Recherche dans l'index des adresses publiées par les plateformes (voir format.ts).
 * Seules les tranches utiles sont téléchargées puis gardées en mémoire ; l'index change une fois par semaine.
 */

const MANIFEST_TTL = 6 * 3600_000;
const MAX_SHARDS = 800; // ≈ 16 Mo en mémoire au plus
const TIMEOUT = 8000;

let manifest: { data: PlatformsManifest; at: number } | null = null;
const shards = new Map<number, Uint8Array>();

async function get(path: string): Promise<Response> {
  const res = await fetch(`${getEnv().PLATFORMS_DATA_URL}/${path}`, {
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

async function getManifest(): Promise<PlatformsManifest> {
  if (manifest && Date.now() - manifest.at < MANIFEST_TTL) return manifest.data;
  const data = platformsManifestSchema.parse(await (await get("manifest.json")).json());
  if (manifest?.data.generatedAt !== data.generatedAt) shards.clear();
  manifest = { data, at: Date.now() };
  return data;
}

async function getShard(n: number): Promise<Uint8Array> {
  const hit = shards.get(n);
  if (hit) {
    shards.delete(n);
    shards.set(n, hit); // le plus récent en dernier
    return hit;
  }
  const buf = new Uint8Array(await (await get(`t/${shardName(n)}.bin`)).arrayBuffer());
  shards.set(n, buf);
  if (shards.size > MAX_SHARDS) shards.delete(shards.keys().next().value!);
  return buf;
}

export interface PlatformLookup {
  /** Adresse → étiquettes issues des listes officielles. */
  labels: Record<string, KnownLabel[]>;
  /** true : l'index n'a pas pu être lu (réseau, mise à jour en cours) : rien ne doit en être conclu. */
  unavailable: boolean;
}

export async function findPlatformLabels(chain: Chain, addresses: Iterable<string>): Promise<PlatformLookup> {
  const list = [...new Set(addresses)];
  if (!list.length) return { labels: {}, unavailable: false };
  try {
    const m = await getManifest();
    const byCode = new Map(m.codes.map((c) => [c.code, c]));
    const bySource = new Map(m.sources.map((s) => [s.id, s]));
    const keys = await Promise.all(list.map(async (a) => ({ a, ...split(await digest(platformKey(a))) })));
    const needed = [...new Set(keys.map((k) => k.shard))];
    const loaded = new Map(await Promise.all(needed.map(async (n) => [n, await getShard(n)] as const)));
    const labels: Record<string, KnownLabel[]> = {};
    for (const { a, shard, key } of keys) {
      const found: KnownLabel[] = [];
      for (const c of new Set(findCodes(loaded.get(shard)!, key))) {
        const code = byCode.get(c);
        const src = code && bySource.get(code.source);
        if (!code || !src) continue;
        found.push({
          chain,
          address: a,
          label: platformLabel(code.platform, code.kind),
          category: "plateforme",
          source: src.name,
          sourceUrl: src.url,
          sourceRef: null,
          licence: "Publication officielle de la plateforme",
          certainty: "etabli",
          importedAt: src.fetchedAt,
          publishedAt: src.publishedAt,
          provenanceVerified: true,
          note: `Liste publiée par ${code.platform} (instantané du ${src.publishedAt ?? "—"}). ${code.kind === "depot" ? "Adresse attribuée à un client : la plateforme peut l'identifier." : "La plateforme peut indiquer à quels clients se rattachent les fonds."}`,
        });
      }
      if (found.length) labels[a] = found;
    }
    return { labels, unavailable: false };
  } catch {
    return { labels: {}, unavailable: true };
  }
}

/** Plateformes couvertes et date de leur liste (pour l'affichage des sources). */
export async function platformSources(): Promise<PlatformsManifest["sources"] | null> {
  try {
    return (await getManifest()).sources;
  } catch {
    return null;
  }
}
