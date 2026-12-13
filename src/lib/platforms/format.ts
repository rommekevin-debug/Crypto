import { z } from "zod";

/**
 * Index des adresses publiées par les plateformes elles-mêmes (preuves de réserves officielles).
 *
 * Construit chaque semaine par scripts/import-platforms.mts et publié sur la branche
 * « donnees-plateformes » du dépôt. Pas d'adresses en clair : chaque adresse est réduite à une
 * empreinte SHA-256 tronquée, rangée dans l'un des 4 096 fichiers (« tranches ») selon ses
 * 12 premiers bits. Pour savoir si une adresse est connue, on ne télécharge que sa tranche
 * (environ 20 ko) : l'adresse elle-même ne quitte jamais le serveur.
 */

export const SHARD_BITS = 12;
export const SHARD_COUNT = 1 << SHARD_BITS;
/** Octets d'empreinte gardés par enregistrement (après les 12 bits de la tranche) + 1 octet de code. */
export const KEY_BYTES = 5;
export const RECORD_BYTES = KEY_BYTES + 1;

export const PLATFORM_KINDS = ["depot", "portefeuille", "plateforme"] as const;
export type PlatformKind = (typeof PLATFORM_KINDS)[number];

export const platformsManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  shardBits: z.literal(SHARD_BITS),
  recordBytes: z.literal(RECORD_BYTES),
  codes: z.array(
    z.object({
      code: z.number().int().min(1).max(255),
      platform: z.string(),
      kind: z.enum(PLATFORM_KINDS),
      source: z.string(),
    }),
  ),
  sources: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string(),
      /** Date de l'instantané publié par la plateforme (AAAA-MM-JJ). */
      publishedAt: z.string().nullable(),
      fetchedAt: z.string(),
      count: z.number().int(),
      sha256: z.string(),
    }),
  ),
  total: z.number().int(),
});
export type PlatformsManifest = z.infer<typeof platformsManifestSchema>;

const EVM = /^0x[0-9a-fA-F]{40}$/;

/**
 * Forme canonique d'une adresse pour l'empreinte : 0x… et bech32 en minuscules, le reste tel quel
 * (base58 et autres formats sont sensibles à la casse). L'adresse doit déjà être validée.
 */
export function platformKey(address: string): string {
  if (EVM.test(address)) return address.toLowerCase();
  if (/^(bc1|ltc1|tb1)/i.test(address)) return address.toLowerCase();
  return address;
}

export async function digest(key: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)));
}

/** Numéro de tranche (12 premiers bits) et clé de 5 octets qui suit. */
export function split(h: Uint8Array): { shard: number; key: Uint8Array } {
  return { shard: (h[0] << 4) | (h[1] >> 4), key: h.subarray(2, 2 + KEY_BYTES) };
}

export const shardName = (shard: number) => shard.toString(16).padStart(3, "0");

function compare(buf: Uint8Array, offset: number, key: Uint8Array): number {
  for (let i = 0; i < KEY_BYTES; i++) {
    const d = buf[offset + i] - key[i];
    if (d) return d;
  }
  return 0;
}

/** Codes trouvés pour une clé dans une tranche triée (plusieurs sources peuvent connaître la même adresse). */
export function findCodes(shard: Uint8Array, key: Uint8Array): number[] {
  const n = Math.floor(shard.length / RECORD_BYTES);
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (compare(shard, mid * RECORD_BYTES, key) < 0) lo = mid + 1;
    else hi = mid;
  }
  const out: number[] = [];
  for (let i = lo; i < n && compare(shard, i * RECORD_BYTES, key) === 0; i++)
    out.push(shard[i * RECORD_BYTES + KEY_BYTES]);
  return out;
}

/** Texte court affiché sur la fiche, selon la nature de l'adresse. */
export function platformLabel(platform: string, kind: PlatformKind): string {
  if (kind === "depot") return `${platform} — adresse de dépôt d'un client`;
  if (kind === "portefeuille") return `${platform} — portefeuille de la plateforme`;
  return `${platform} — adresse de la plateforme`;
}
