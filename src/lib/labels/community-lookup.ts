import "server-only";
import { type Chain, isEvm } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { digest, platformKey, shardName, split } from "@/lib/platforms/format";
import {
  type CommunityManifest,
  communityManifestSchema,
  EVM_NETWORKS,
  type Network,
  networkLabel,
  shardSchema,
  toHex,
} from "./community";
import type { KnownLabel } from "./lookup";

/**
 * Recherche dans l'index des grandes listes communautaires (voir community.ts), publié avec les listes
 * officielles des plateformes. Seules les tranches utiles (quelques ko) sont téléchargées, puis gardées
 * en mémoire : l'index change une fois par semaine.
 */

const MANIFEST_TTL = 6 * 3600_000;
const MAX_SHARDS = 1500; // ≈ 6 Mo en mémoire au plus
const TIMEOUT = 8000;
/** Téléchargements simultanés au plus (graphe et listes de transactions : jusqu'à des centaines d'adresses). */
const PARALLEL = 16;

type Shard = ReturnType<typeof shardSchema.parse>;
let manifest: { data: CommunityManifest; at: number } | null = null;
const shards = new Map<number, Shard>();

async function get(path: string): Promise<Response> {
  const res = await fetch(`${getEnv().PLATFORMS_DATA_URL}/${path}`, {
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

async function getManifest(): Promise<CommunityManifest> {
  if (manifest && Date.now() - manifest.at < MANIFEST_TTL) return manifest.data;
  const data = communityManifestSchema.parse(await (await get("etiquettes.json")).json());
  if (manifest?.data.generatedAt !== data.generatedAt) shards.clear();
  manifest = { data, at: Date.now() };
  return data;
}

async function getShard(n: number): Promise<Shard> {
  const hit = shards.get(n);
  if (hit) {
    shards.delete(n);
    shards.set(n, hit);
    return hit;
  }
  const data = shardSchema.parse(await (await get(`e/${shardName(n)}.json`)).json());
  shards.set(n, data);
  if (shards.size > MAX_SHARDS) shards.delete(shards.keys().next().value!);
  return data;
}

async function inBatches<T, R>(items: T[], fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

export interface CommunityLookup {
  labels: Record<string, KnownLabel[]>;
  /** true : l'index n'a pas pu être lu ; rien ne doit en être conclu. */
  unavailable: boolean;
}

/** Une étiquette relevée sur un autre réseau ne vaut que pour les adresses 0x (même clé, même titulaire en général). */
const comparable = (chain: Chain, net: Network) => net === chain || (isEvm(chain) && EVM_NETWORKS.includes(net));

export async function findCommunityLabels(chain: Chain, addresses: Iterable<string>): Promise<CommunityLookup> {
  const list = [...new Set(addresses)];
  if (!list.length) return { labels: {}, unavailable: false };
  try {
    const m = await getManifest();
    const keys = await Promise.all(list.map(async (a) => ({ a, ...split(await digest(platformKey(a))) })));
    const needed = [...new Set(keys.map((k) => k.shard))];
    const loaded = new Map(needed.map((n, i) => [n, i]));
    const data = await inBatches(needed, getShard);
    const labels: Record<string, KnownLabel[]> = {};
    for (const { a, shard, key } of keys) {
      const hex = toHex(key);
      const hits = data[loaded.get(shard)!].filter((r) => r[0] === hex && comparable(chain, r[1]));
      if (!hits.length) continue;
      // Même libellé relevé sur plusieurs réseaux : une seule étiquette, avec les réseaux d'origine.
      const groups = new Map<string, { rec: (typeof hits)[number]; nets: Network[]; here: boolean }>();
      for (const r of hits) {
        const k = `${r[2]}|${r[3]}`;
        const g = groups.get(k) ?? { rec: r, nets: [], here: false };
        if (r[1] === chain) {
          g.here = true;
          g.rec = r;
        } else g.nets.push(r[1]);
        groups.set(k, g);
      }
      const found: KnownLabel[] = [];
      for (const { rec, nets, here } of groups.values()) {
        const src = m.sources[rec[4]];
        const category = m.categories[rec[3]];
        if (!src || !category) continue;
        found.push({
          chain,
          address: a,
          label: here ? rec[2] : `${rec[2]} (relevée sur ${nets.map(networkLabel).join(", ")})`,
          category,
          source: src.name,
          sourceUrl: src.url,
          sourceRef: rec[5],
          licence: src.licence,
          certainty: src.certainty,
          importedAt: src.fetchedAt,
          publishedAt: src.publishedAt,
          provenanceVerified: src.provenanceVerified,
          note: here
            ? src.note
            : `${src.note} Étiquette relevée sur un autre réseau compatible : même adresse, mais pas forcément le même usage (un contrat peut différer d'un réseau à l'autre).`,
        });
      }
      // Les étiquettes du réseau consulté d'abord.
      found.sort((x, y) => Number(/\(relevée sur /.test(x.label)) - Number(/\(relevée sur /.test(y.label)));
      labels[a] = found;
    }
    return { labels, unavailable: false };
  } catch {
    return { labels: {}, unavailable: true };
  }
}

/** Sources de l'index (pour l'affichage), null si injoignable. */
export async function communitySources(): Promise<CommunityManifest["sources"] | null> {
  try {
    return (await getManifest()).sources;
  } catch {
    return null;
  }
}
