"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Chain } from "@/lib/chains/types";
import { postJson } from "@/lib/ui/api";
import { type EurPrice, formatEurCents, type PricePair, priceKey, pricePair, valueCents } from "./pairs";

/**
 * Cours en euros côté navigateur : les demandes des composants sont regroupées en un seul appel
 * à notre route /api/cours (le navigateur ne contacte jamais Kraken directement).
 */
type Entry = EurPrice | null | "loading" | "error";
const cache = new Map<string, Entry>();
const listeners = new Set<() => void>();
let pending = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

const notify = () => listeners.forEach((l) => l());

async function flush() {
  timer = null;
  const keys = [...pending];
  pending = new Set();
  for (let i = 0; i < keys.length; i += 500) {
    const batch = keys.slice(i, i + 500);
    const items = batch.map((k) => {
      const [pair, date] = k.split("|");
      return { pair, date };
    });
    const r = await postJson<{ prices: Record<string, EurPrice | null> }>("/api/cours", { items });
    for (const k of batch) cache.set(k, r.ok ? (r.data.prices[k] ?? null) : "error");
  }
  notify();
}

function request(key: string) {
  if (cache.has(key) && cache.get(key) !== "error") return;
  cache.set(key, "loading");
  pending.add(key);
  timer ??= setTimeout(() => void flush(), 30);
}

/** Récupère en lot des cours (utilisé par les exports). */
export async function fetchPrices(reqs: { pair: PricePair; date: string }[]): Promise<Record<string, EurPrice | null>> {
  const out: Record<string, EurPrice | null> = {};
  const uniq = [...new Set(reqs.map((r) => priceKey(r.pair, r.date)))];
  for (let i = 0; i < uniq.length; i += 500) {
    const items = uniq.slice(i, i + 500).map((k) => {
      const [pair, date] = k.split("|");
      return { pair, date };
    });
    const r = await postJson<{ prices: Record<string, EurPrice | null> }>("/api/cours", { items });
    if (!r.ok) throw new Error(r.error);
    Object.assign(out, r.data.prices);
  }
  return out;
}

export const todayUtc = () => new Date().toISOString().slice(0, 10);

/** Valeur en euros d'un montant à une date (AAAA-MM-JJ, UTC). null : non valorisable ; undefined : en cours. */
export function useEurValue(
  chain: Chain,
  contract: string | null,
  raw: string,
  decimals: number,
  date: string | null,
): { text: string; price: EurPrice } | null | undefined {
  const pair = pricePair(chain, contract);
  const key = pair && date ? priceKey(pair, date) : null;
  const entry = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (key ? cache.get(key) : null),
    () => undefined,
  );
  useEffect(() => {
    if (key) request(key);
  }, [key]);
  if (!key) return null;
  if (entry === undefined || entry === "loading") return undefined;
  if (entry === null || entry === "error") return null;
  return { text: formatEurCents(valueCents(raw, decimals, entry.eur)), price: entry };
}
