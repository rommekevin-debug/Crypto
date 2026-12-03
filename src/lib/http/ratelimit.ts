import { RateLimitedError, UpstreamError } from "./errors";

export type Sleep = (ms: number) => Promise<void>;
export const realSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * File d'attente par source : les requêtes partent une par une, espacées d'au moins `minIntervalMs`.
 * Limite : sur Vercel, chaque instance de fonction a sa propre file (pas de coordination globale).
 * Le cache (serveur et local) et la temporisation sur 429 compensent.
 */
export class ProviderQueue {
  private tail: Promise<void> = Promise.resolve();
  private last = Number.NEGATIVE_INFINITY;

  constructor(
    readonly minIntervalMs: number,
    private readonly sleep: Sleep = realSleep,
    private readonly now: () => number = () => Date.now(),
  ) {}

  run<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.tail.then(async () => {
      const wait = this.last + this.minIntervalMs - this.now();
      if (wait > 0) await this.sleep(wait);
      this.last = this.now();
      return fn();
    });
    this.tail = p.then(
      () => undefined,
      () => undefined,
    );
    return p;
  }
}

/** En-tête Retry-After (secondes ou date HTTP) → millisecondes. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const s = Number(value);
  if (Number.isFinite(s) && s >= 0) return s * 1000;
  const d = Date.parse(value);
  return Number.isNaN(d) ? null : Math.max(0, d - now);
}

export interface BackoffOptions {
  source: string;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: Sleep;
  /** Certaines sources signalent la limite autrement qu'en 429 (ex. TronGrid : 403). */
  isRateLimited?: (res: Response) => boolean | Promise<boolean>;
}

/**
 * Exécute la requête ; en cas de 429 (ou d’erreur réseau / 500, 502-504), attend puis réessaie
 * avec un délai qui double à chaque tentative (1 s, 2 s, 4 s…), en respectant Retry-After.
 */
export async function fetchWithBackoff(doFetch: () => Promise<Response>, opts: BackoffOptions): Promise<Response> {
  const { source, maxRetries = 3, baseDelayMs = 1000, maxDelayMs = 8000, sleep = realSleep } = opts;
  for (let attempt = 0; ; attempt++) {
    const backoff = Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);
    let res: Response;
    try {
      res = await doFetch();
    } catch {
      if (attempt >= maxRetries) throw new UpstreamError(source, null, "source injoignable");
      await sleep(backoff);
      continue;
    }
    const limited = res.status === 429 || (opts.isRateLimited ? await opts.isRateLimited(res) : false);
    if (limited) {
      const ra = parseRetryAfter(res.headers.get("retry-after"));
      if (attempt >= maxRetries) {
        throw new RateLimitedError(source, Math.max(1, Math.ceil((ra ?? backoff * 2) / 1000)));
      }
      await sleep(Math.min(ra ?? backoff, maxDelayMs));
      continue;
    }
    // 500 inclus : certaines sources publiques (ex. Blockscout) renvoient des 500 passagères.
    if ([500, 502, 503, 504].includes(res.status) && attempt < maxRetries) {
      await sleep(backoff);
      continue;
    }
    return res;
  }
}
