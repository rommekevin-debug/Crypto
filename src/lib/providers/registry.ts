import "server-only";
import { type Chain, CHAIN_LABELS } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { ProviderQueue } from "@/lib/http/ratelimit";
import { MempoolProvider } from "./bitcoin/mempool";
import { AnkrProvider } from "./ethereum/ankr";
import { BlockscoutProvider } from "./ethereum/blockscout";
import { EtherscanProvider } from "./ethereum/etherscan";
import { SolanaRpcProvider } from "./solana/rpc";
import { ToncenterProvider } from "./ton/toncenter";
import { TronGridProvider } from "./tron/trongrid";
import { BlockchairProvider } from "./utxo/blockchair";
import { XrplProvider } from "./xrp/xrpl";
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
  /** Secrets présents dans le chemin des URL, masqués au journal. */
  secrets?: string[];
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
          // Les clés « proapi_ » ne valent que pour l'API multi-réseaux ; l'instance publique n'en a pas besoin.
          env.ETH_API_BASE.startsWith(env.BLOCKSCOUT_MULTICHAIN_BASE) ? env.BLOCKSCOUT_API_KEY : null,
          `Blockscout (${new URL(env.ETH_API_BASE).host})`,
        ),
        queue: new ProviderQueue(env.ETH_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "litecoin":
      entry = {
        provider: new MempoolProvider(
          env.LTC_API_BASE,
          env.LTC_EXPLORER_BASE,
          new URL(env.LTC_API_BASE).host,
          "litecoin",
        ),
        queue: new ProviderQueue(env.LTC_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "polygon":
      // Polygon est réservé aux offres payantes chez Blockscout, mais gratuit chez Etherscan.
      if (env.ETHERSCAN_API_KEY) {
        entry = {
          provider: new EtherscanProvider(
            env.ETHERSCAN_API_BASE,
            L2.polygon.chainId,
            "https://polygonscan.com",
            env.ETHERSCAN_API_KEY,
            "Etherscan (Polygon)",
            "polygon",
          ),
          queue: new ProviderQueue(env.ETHERSCAN_MIN_INTERVAL_MS),
          headers: {},
          // Etherscan signale un dépassement par une réponse 200 « rate limit reached ».
          isRateLimited: async (res) => res.ok && /rate limit reached/i.test(await res.clone().text()),
        };
        break;
      }
    // Sans clé Etherscan : Blockscout (offre payante nécessaire).
    // falls through
    case "base":
    case "arbitrum": {
      const l2 = L2[chain];
      entry = {
        provider: new BlockscoutProvider(
          `${env.BLOCKSCOUT_MULTICHAIN_BASE}/${l2.chainId}`,
          l2.explorer,
          env.BLOCKSCOUT_API_KEY,
          `Blockscout (${CHAIN_LABELS[chain]})`,
          chain,
        ),
        queue: new ProviderQueue(env.L2_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    }
    case "dogecoin":
    case "bitcoincash":
    case "zcash":
      entry = {
        provider: new BlockchairProvider(env.BLOCKCHAIR_API_BASE, chain, `Blockchair (${CHAIN_LABELS[chain]})`),
        // Une seule file pour les trois réseaux : la limite de Blockchair est commune.
        queue: blockchairQueue(env.BLOCKCHAIR_MIN_INTERVAL_MS),
        headers: {},
        // Blockchair signale un dépassement par 402 ou 430.
        isRateLimited: async (res) => res.status === 402 || res.status === 430,
      };
      break;
    case "xrp":
      entry = {
        provider: new XrplProvider(
          env.XRP_RPC_BASE,
          env.XRP_EXPLORER_BASE,
          `Nœud public XRP Ledger (${new URL(env.XRP_RPC_BASE).host})`,
        ),
        queue: new ProviderQueue(env.XRP_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "ton":
      entry = {
        provider: new ToncenterProvider(
          env.TON_API_BASE,
          env.TON_EXPLORER_BASE,
          `toncenter (${new URL(env.TON_API_BASE).host})`,
        ),
        queue: new ProviderQueue(
          env.TONCENTER_API_KEY ? Math.min(env.TON_MIN_INTERVAL_MS, 150) : env.TON_MIN_INTERVAL_MS,
        ),
        headers: env.TONCENTER_API_KEY ? { "X-API-Key": env.TONCENTER_API_KEY } : {},
      };
      break;
    case "optimism":
      entry = {
        provider: new BlockscoutProvider(
          env.OP_API_BASE,
          env.OP_EXPLORER_BASE,
          null,
          `Blockscout (${new URL(env.OP_API_BASE).host})`,
          "optimism",
        ),
        queue: new ProviderQueue(env.OP_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "avalanche":
      entry = {
        provider: new EtherscanProvider(
          env.AVAX_API_BASE,
          43114,
          env.AVAX_EXPLORER_BASE,
          null,
          `Routescan (Avalanche)`,
          "avalanche",
        ),
        queue: new ProviderQueue(env.AVAX_MIN_INTERVAL_MS),
        headers: {},
        isRateLimited: async (res) => res.ok && /rate limit/i.test(await res.clone().text()),
      };
      break;
    case "bsc":
      entry = {
        provider: new AnkrProvider(
          env.ANKR_API_BASE,
          env.ANKR_API_KEY,
          "bsc",
          env.BSC_RPC_BASE,
          env.BSC_EXPLORER_BASE,
          env.ANKR_API_KEY
            ? `Ankr et nœud public BNB Chain (${new URL(env.BSC_RPC_BASE).host})`
            : `Nœud public BNB Chain (${new URL(env.BSC_RPC_BASE).host})`,
          "bsc",
        ),
        queue: new ProviderQueue(env.BSC_MIN_INTERVAL_MS),
        headers: {},
        secrets: env.ANKR_API_KEY ? [env.ANKR_API_KEY] : [],
      };
      break;
    case "solana":
      entry = {
        provider: new SolanaRpcProvider(
          env.SOLANA_RPC_BASE,
          env.SOLANA_EXPLORER_BASE,
          `Nœud public Solana (${new URL(env.SOLANA_RPC_BASE).host})`,
        ),
        queue: new ProviderQueue(env.SOLANA_MIN_INTERVAL_MS),
        headers: {},
      };
      break;
    case "tron":
      entry = {
        provider: new TronGridProvider(
          env.TRON_API_BASE,
          env.TRON_EXPLORER_BASE,
          `TronGrid (${new URL(env.TRON_API_BASE).host})`,
        ),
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

let sharedBlockchair: ProviderQueue | null = null;
const blockchairQueue = (ms: number) => (sharedBlockchair ??= new ProviderQueue(ms));

const L2 = {
  base: { chainId: 8453, explorer: "https://base.blockscout.com" },
  arbitrum: { chainId: 42161, explorer: "https://arbitrum.blockscout.com" },
  polygon: { chainId: 137, explorer: "https://polygon.blockscout.com" },
} as const;

/** Raison pour laquelle un réseau est indisponible, ou null s'il est disponible. */
export function chainDisabledReason(chain: Chain): string | null {
  const env = getEnv();
  if (chain === "polygon" && !env.ETHERSCAN_API_KEY && !env.BLOCKSCOUT_API_KEY) {
    return "Le réseau Polygon nécessite une clé gratuite Etherscan, qui n'est pas configurée sur ce site.";
  }
  if ((chain === "base" || chain === "arbitrum") && !env.BLOCKSCOUT_API_KEY) {
    return `Le réseau ${CHAIN_LABELS[chain]} nécessite une clé gratuite Blockscout, qui n'est pas configurée sur ce site.`;
  }
  return null;
}
