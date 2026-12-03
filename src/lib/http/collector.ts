import { randomUUID } from "node:crypto";
import { type AuditRecord, signRecord } from "@/lib/audit/record";
import type { AuditSink, CacheStore, CachedResponse } from "./fetcher";

/**
 * Cache en mémoire du serveur (par instance, borné en taille). Rien n'est écrit sur disque
 * ni dans une base : les données durables vivent dans le dossier local de l'enquêteur.
 */
export class MemoryCache {
  private entries = new Map<string, { sha: string; at: string; expires: number }>();
  private bodies = new Map<string, string>();
  private bytes = 0;

  constructor(private readonly maxBytes = 20 * 1024 * 1024) {}

  get(key: string, now = Date.now()): CachedResponse | null {
    const e = this.entries.get(key);
    if (!e || e.expires < now) return null;
    const text = this.bodies.get(e.sha);
    return text === undefined ? null : { text, responseSha256: e.sha, fetchedAt: e.at };
  }

  put(key: string, sha: string, text: string, ttlSeconds: number, now = Date.now()) {
    if (!this.bodies.has(sha)) {
      this.bodies.set(sha, text);
      this.bytes += text.length;
    }
    this.entries.set(key, { sha, at: new Date(now).toISOString(), expires: now + ttlSeconds * 1000 });
    // Éviction des plus anciennes entrées au-delà de la taille maximale.
    while (this.bytes > this.maxBytes && this.entries.size > 0) {
      const [oldKey, old] = this.entries.entries().next().value as [string, { sha: string }];
      this.entries.delete(oldKey);
      if (![...this.entries.values()].some((x) => x.sha === old.sha)) {
        this.bytes -= this.bodies.get(old.sha)?.length ?? 0;
        this.bodies.delete(old.sha);
      }
    }
  }
}

const shared = new MemoryCache();

/**
 * Rassemble, pour une requête de l'enquêteur, les consultations signées et les réponses brutes,
 * qui lui sont renvoyées pour être enregistrées dans son dossier local.
 */
export class ConsultationCollector {
  readonly records: AuditRecord[] = [];
  readonly raw: Record<string, string> = {};

  constructor(
    private readonly secret: string,
    private readonly memory: MemoryCache = shared,
  ) {}

  cache(): CacheStore {
    return {
      get: async (k) => this.memory.get(k),
      archive: async (text, sha) => {
        this.raw[sha] = text;
      },
      // Texte retrouvé par son empreinte : sûr même avec des requêtes simultanées.
      put: async (e) => {
        const text = this.raw[e.responseSha256];
        if (text !== undefined) this.memory.put(e.cacheKey, e.responseSha256, text, e.ttlSeconds);
      },
    };
  }

  audit(): AuditSink {
    return {
      log: async (e) => {
        this.records.push(
          signRecord(this.secret, {
            v: 1,
            id: randomUUID(),
            action: "consultation",
            at: new Date().toISOString(),
            chain: e.chain,
            address: e.address,
            source: e.source,
            requestUrl: e.requestUrl,
            httpStatus: e.httpStatus,
            sha256: e.responseSha256,
            fetchedAt: e.cachedAt,
            fromCache: e.fromCache,
          }),
        );
      },
    };
  }
}
