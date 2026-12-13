import "server-only";
import { UpstreamError } from "@/lib/http/errors";
import { fetchWithBackoff, ProviderQueue } from "@/lib/http/ratelimit";
import { z } from "zod";
import type { EurPrice, PricePair } from "./pairs";

/**
 * Cours historiques en euros (bougies Kraken). Kraken ne renvoie que les 720 dernières bougies :
 * bougies journalières pour les ~2 dernières années, hebdomadaires au-delà (≈ 13 ans).
 * Prix retenu : moyenne pondérée par les volumes (VWAP) de la période, à défaut le cours de clôture.
 * Aucune adresse n'est envoyée : seules la paire et la période sont demandées.
 */

const BASE = "https://api.kraken.com/0/public/OHLC";
const DAY = 86_400;
const queue = new ProviderQueue(1100);
const cache = new Map<string, { at: number; candles: Candle[] }>();
const TTL_MS = 6 * 3600 * 1000;

interface Candle {
  t: number; // début de période, secondes UTC
  vwap: string;
  close: string;
}

const ohlcSchema = z.object({
  error: z.array(z.string()),
  result: z.record(z.string(), z.unknown()).optional(),
});
const row = z.tuple([z.number(), z.string(), z.string(), z.string(), z.string(), z.string(), z.string(), z.number()]);

export function parseOhlc(data: unknown): Candle[] {
  const r = ohlcSchema.safeParse(data);
  if (!r.success || r.data.error.length || !r.data.result)
    throw new UpstreamError("Kraken", null, "réponse dans un format inattendu");
  const key = Object.keys(r.data.result).find((k) => k !== "last");
  const rows = z.array(row).safeParse(key ? r.data.result[key] : null);
  if (!rows.success) throw new UpstreamError("Kraken", null, "réponse dans un format inattendu");
  return rows.data.map(([t, , , , close, vwap]) => ({ t, vwap, close }));
}

async function series(pair: PricePair, interval: 1440 | 10080, fetchImpl: typeof fetch = fetch): Promise<Candle[]> {
  const k = `${pair}:${interval}`;
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.candles;
  const res = await queue.run(() =>
    fetchWithBackoff(
      () =>
        fetchImpl(`${BASE}?pair=${pair}&interval=${interval}`, {
          signal: AbortSignal.timeout(15000),
          cache: "no-store",
        }),
      { source: "Kraken" },
    ),
  );
  if (!res.ok) throw new UpstreamError("Kraken", res.status);
  const candles = parseOhlc(await res.json());
  cache.set(k, { at: Date.now(), candles });
  return candles;
}

const iso = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
const pick = (c: Candle) => (Number(c.vwap) > 0 ? c.vwap : c.close);

/** Cherche le cours d'un jour (AAAA-MM-JJ) dans des bougies journalières puis hebdomadaires. */
export function findPrice(day: string, daily: Candle[], weekly: Candle[]): EurPrice | null {
  const t = Date.parse(`${day}T00:00:00Z`) / 1000;
  const d = daily.find((c) => c.t === t);
  if (d) return { eur: pick(d), basis: "jour", from: day };
  if (daily.length && t >= daily[0].t) return null; // jour sans échange
  const w = weekly.find((c) => c.t <= t && t < c.t + 7 * DAY);
  return w ? { eur: pick(w), basis: "semaine", from: iso(w.t) } : null;
}

export async function eurPrices(
  pair: PricePair,
  days: string[],
  fetchImpl?: typeof fetch,
): Promise<Record<string, EurPrice | null>> {
  const daily = await series(pair, 1440, fetchImpl);
  const oldest = daily[0]?.t ?? Infinity;
  const needWeekly = days.some((d) => Date.parse(`${d}T00:00:00Z`) / 1000 < oldest);
  const weekly = needWeekly ? await series(pair, 10080, fetchImpl) : [];
  return Object.fromEntries(days.map((d) => [d, findPrice(d, daily, weekly)]));
}
