import "server-only";
import type { Chain } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { ProviderQueue } from "@/lib/http/ratelimit";
import { MempoolProvider } from "./bitcoin/mempool";
import { BlockscoutProvider } from "./ethereum/blockscout";
import { TronGridProvider } from "./tron/trongrid";
import type { ChainProvider } from "./types";

/**
 * Choix du fournisseur par blockchain, piloté par les variables d'environnement.
 * Pour passer sur un nœud personnel : changer BTC_API_BASE (instance mempool/Esplora)
 * ETH_API_BASE (instance Blockscout) ou TRON_API_BASE (nœud exposant l'API TronGrid v1),
 * sans toucher au reste du code.
 * Un nouveau type de source s'ajoute ici, derrière l'interface ChainProvider.
 */

interface Entry {
  provider: ChainProvider;
  queue: ProviderQueue;
  headers: Record<string, string>;
  /** Réponses à traiter comme une limite de débit, en plus du code 429. */
  isRateLimited?: (res: Response) => Promise<boolean>;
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
      entry = {
        provider: new TronGridProvider(env.TRON_API_BASE, env.TRON_EXPLORER_BASE, `TronGrid (${new URL(env.TRON_API_BASE).host})`),
        queue: new ProviderQueue(env.TRON_MIN_INTERVAL_MS),
        headers: env.TRONGRID_API_KEY ? { "TRON-PRO-API-KEY": env.TRONGRID_API_KEY } : {},
        // TronGrid signale aussi un dépassement par un code 403 « frequency limit ».
        isRateLimited: async (res) => res.status === 403 && /frequency|limit/i.test(await res.clone().text()),
      };
      break;
  }
  entries.set(chain, entry);
  return entry;
}

export function isChainEnabled(chain: Chain): boolean {
  return chain === "bitcoin" || chain === "ethereum" || chain === "tron";
}
