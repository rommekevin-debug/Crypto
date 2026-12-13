import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type { Chain } from "@/lib/chains/types";
import type { HttpGetter } from "@/lib/providers/types";
import { UpstreamError, UpstreamNotFoundError } from "./errors";
import { fetchWithBackoff, type ProviderQueue, type Sleep } from "./ratelimit";

export const sha256Hex = (s: string | Uint8Array) => bytesToHex(sha256(typeof s === "string" ? utf8ToBytes(s) : s));

/** Retire les paramètres secrets d'une URL avant de la stocker ou de la journaliser. */
export function redactUrl(url: string): string {
  const u = new URL(url);
  for (const k of [...u.searchParams.keys()]) {
    if (/^(api_?key|key|token|apikey)$/i.test(k)) u.searchParams.set(k, "***");
  }
  return u.toString();
}

export interface CachedResponse {
  /** Texte exact reçu de la source (permet de recalculer l'empreinte). */
  text: string;
  responseSha256: string;
  fetchedAt: string;
}

export interface CacheStore {
  get(cacheKey: string): Promise<CachedResponse | null>;
  /** Archive permanente de la réponse brute (dédoublonnée par empreinte). */
  archive(text: string, responseSha256: string): Promise<void>;
  /** Entrée de cache à durée limitée pointant vers l'archive. */
  put(entry: {
    cacheKey: string;
    provider: string;
    requestUrl: string;
    responseSha256: string;
    ttlSeconds: number;
  }): Promise<void>;
}

export interface AuditEntry {
  action: "consultation";
  chain: Chain | null;
  address: string;
  source: string;
  requestUrl: string;
  cacheKey: string;
  responseSha256: string | null;
  fromCache: boolean;
  httpStatus: number | null;
  cachedAt: string | null;
}

export interface AuditSink {
  log(entry: AuditEntry): Promise<void>;
}

export interface FetcherDeps {
  cache: CacheStore;
  audit: AuditSink;
  queue: ProviderQueue;
  source: string; // nom lisible de la source (ex. "mempool.space")
  /** null : source hors des réseaux suivis (Monero). */
  chain: Chain | null;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  sleep?: Sleep;
  timeoutMs?: number;
  isRateLimited?: (res: Response) => boolean | Promise<boolean>;
  /** Secrets placés dans le chemin de l'URL (ex. jeton Ankr) : masqués au journal et dans la clé de cache. */
  secrets?: string[];
}

/**
 * Client HTTP serveur : cache serveur (mémoire) → file d'attente → temporisation sur 429 → journal d'audit.
 * Chaque consultation (réseau ou cache) est inscrite au journal avec l'empreinte SHA-256 de la réponse.
 */
export function createHttpGetter(deps: FetcherDeps): HttpGetter {
  const fetchImpl = deps.fetchImpl ?? fetch;
  return {
    async getJson(url, { ttlSeconds, address, body: postBody }) {
      const payload = postBody === undefined ? null : JSON.stringify(postBody);
      // Pour une lecture de contrat (POST), le corps envoyé figure au journal à côté de l'URL.
      const masked = (deps.secrets ?? []).reduce((u, k) => (k ? u.split(k).join("***") : u), redactUrl(url));
      const safeUrl = payload === null ? masked : `${masked} POST ${payload}`;
      const cacheKey = sha256Hex(`${deps.source}\n${safeUrl}`);

      const hit = await deps.cache.get(cacheKey);
      if (hit) {
        await deps.cache.archive(hit.text, hit.responseSha256);
        await deps.audit.log({
          action: "consultation",
          chain: deps.chain,
          address,
          source: deps.source,
          requestUrl: safeUrl,
          cacheKey,
          responseSha256: hit.responseSha256,
          fromCache: true,
          httpStatus: null,
          cachedAt: hit.fetchedAt,
        });
        return JSON.parse(hit.text) as unknown;
      }

      const res = await deps.queue.run(() =>
        fetchWithBackoff(
          () =>
            fetchImpl(url, {
              ...(payload === null ? {} : { method: "POST", body: payload }),
              headers: {
                accept: "application/json",
                ...(payload === null ? {} : { "content-type": "application/json" }),
                ...deps.headers,
              },
              signal: AbortSignal.timeout(deps.timeoutMs ?? 20000),
              cache: "no-store",
              referrerPolicy: "no-referrer",
            }),
          { source: deps.source, sleep: deps.sleep, isRateLimited: deps.isRateLimited },
        ),
      );

      const text = await res.text();
      const responseSha256 = sha256Hex(text);
      await deps.cache.archive(text, responseSha256);
      const logNetwork = (status: number) =>
        deps.audit.log({
          action: "consultation",
          chain: deps.chain,
          address,
          source: deps.source,
          requestUrl: safeUrl,
          cacheKey,
          responseSha256,
          fromCache: false,
          httpStatus: status,
          cachedAt: null,
        });

      if (res.status === 404) {
        await logNetwork(404);
        throw new UpstreamNotFoundError(deps.source);
      }
      if (!res.ok) {
        await logNetwork(res.status);
        throw new UpstreamError(deps.source, res.status);
      }
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        await logNetwork(res.status);
        throw new UpstreamError(deps.source, res.status, "réponse non JSON");
      }
      await deps.cache.put({ cacheKey, provider: deps.source, requestUrl: safeUrl, responseSha256, ttlSeconds });
      await logNetwork(res.status);
      return body;
    },
  };
}
