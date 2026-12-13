import { z } from "zod";
import { PRICE_PAIRS, PRICE_SOURCE, priceKey, type EurPrice } from "@/lib/prices/pairs";
import { eurPrices } from "@/lib/prices/kraken";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)));
const input = z.object({ items: z.array(z.object({ pair: z.enum(PRICE_PAIRS), date: day })).max(2000) });

/** Cours en euros (par jour UTC) pour une liste de paires et de dates. Aucune adresse n'est transmise. */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { items } = input.parse(await readJson(req, 100_000));
    const byPair = new Map<(typeof PRICE_PAIRS)[number], Set<string>>();
    for (const { pair, date } of items) byPair.set(pair, (byPair.get(pair) ?? new Set()).add(date));
    const prices: Record<string, EurPrice | null> = {};
    for (const [pair, days] of byPair) {
      const r = await eurPrices(pair, [...days]);
      for (const [d, p] of Object.entries(r)) prices[priceKey(pair, d)] = p;
    }
    return ok({ prices, source: PRICE_SOURCE });
  } catch (e) {
    return errorResponse(e);
  }
}
