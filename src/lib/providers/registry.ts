import "server-only";
import type { Chain } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { ProviderQueue } from "@/lib/http/ratelimit";
import { MempoolProvider } from "./bitcoin/mempool";
import { BlockscoutProvider } from "./ethereum/blockscout";
import type { ChainProvider } from "./types";

/**
 * Choix du fournisseur par blockchain, piloté par les variables d'environnement.
 * Pour passer sur un nœud personnel : changer BTC_API_BASE (instance mempool/Esplora)
 * ou ETH_API_BASE (instance Blockscout), sans toucher au reste du code.
 * Un nouveau type de source s'ajoute ici, derrière l'interface ChainProvider.
 */

interface Entry {
  provider: ChainProvider;
  queue: ProviderQueue;
  headers: Record<string, string>;
}

const entries = new Map<Chain, Entry>();

export function getProvider(chain: Chain): Entry {
  const existing = entries.get(chain);
  if (existing) return existing;
  const env = getEnv();
  let entry: Entry;
  switch (chain) {
    case "bitcoin":
      entry = {
        provider: new MempoolProvider(env.BTC_API_BASE, env.BTC_EXPLORER_BASE, new URL(env.BTC_API_BASE).host),
        queue: new ProviderQueue(env.BTC_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "ethereum":
      entry = {
        provider: new BlockscoutProvider(
          env.ETH_API_BASE,
          env.ETH_EXPLORER_BASE,
          env.BLOCKSCOUT_API_KEY,
          `Blockscout (${new URL(env.ETH_API_BASE).host})`,
        ),
        queue: new ProviderQueue(env.ETH_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "tron":
      throw new Error("Tron sera disponible en phase 2.");
  }
  entries.set(chain, entry);
  return entry;
}

export function isChainEnabled(chain: Chain): boolean {
  return chain === "bitcoin" || chain === "ethereum";
}
