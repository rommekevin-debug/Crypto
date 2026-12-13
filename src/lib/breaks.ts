import type { BtcIo, Movement } from "@/lib/providers/types";

/**
 * Points de rupture : endroits où le lien entre fonds entrants et sortants se perd ou change de nature
 * (mélangeur, CoinJoin, pont vers une autre blockchain, échange d'un jeton contre un autre).
 * Ce sont des indices calculés, jamais des certitudes : l'écran les présente comme tels.
 */

export const BREAK_CATEGORIES = ["melangeur", "pont", "echange"] as const;
export type BreakCategory = (typeof BREAK_CATEGORIES)[number];
export const isBreakCategory = (c: string): c is BreakCategory => (BREAK_CATEGORIES as readonly string[]).includes(c);

/** CoinJoin probable : au moins 3 entrées et au moins 3 sorties de même montant. */
export function coinJoinInfo(btc: {
  inputs: BtcIo[];
  outputs: BtcIo[];
}): { equalOutputs: number; value: string } | null {
  if (btc.inputs.length < 3) return null;
  const counts = new Map<string, number>();
  for (const o of btc.outputs) if (o.value !== "0") counts.set(o.value, (counts.get(o.value) ?? 0) + 1);
  let best: { equalOutputs: number; value: string } | null = null;
  for (const [value, n] of counts) if (n >= 3 && (!best || n > best.equalOutputs)) best = { equalOutputs: n, value };
  return best;
}

export interface SwapInfo {
  address: string;
  sent: string[];
  received: string[];
}

const assetKey = (m: Movement) => (m.contract ?? m.asset).toLowerCase();

/**
 * Échange de jetons probable : une même adresse envoie un actif et en reçoit un autre dans la même transaction
 * (ex. USDT → ETH via un échange décentralisé). On garde l'adresse qui a l'échange le plus net.
 */
export function swapInfo(movements: Movement[]): SwapInfo | null {
  const by = new Map<string, { sent: Map<string, string>; received: Map<string, string> }>();
  const get = (a: string) => {
    let x = by.get(a);
    if (!x) by.set(a, (x = { sent: new Map(), received: new Map() }));
    return x;
  };
  for (const m of movements) {
    if (m.raw === "0") continue;
    if (m.from) get(m.from.toLowerCase()).sent.set(assetKey(m), m.asset);
    if (m.to) get(m.to.toLowerCase()).received.set(assetKey(m), m.asset);
  }
  for (const m of movements) {
    const a = m.from?.toLowerCase();
    if (!a) continue;
    const x = by.get(a)!;
    const sent = [...x.sent].filter(([k]) => !x.received.has(k));
    const received = [...x.received].filter(([k]) => !x.sent.has(k));
    if (sent.length && received.length)
      return { address: m.from!, sent: sent.map(([, v]) => v), received: received.map(([, v]) => v) };
  }
  return null;
}
