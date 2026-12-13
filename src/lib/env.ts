import "server-only";
import { z } from "zod";

const url = z
  .string()
  .url()
  .transform((s) => s.replace(/\/+$/, ""));
const optionalSecret = z
  .string()
  .optional()
  .transform((s) => (s && s.trim() ? s.trim() : null));

const schema = z.object({
  /** Mot de passe d'accès au site (au moins 12 caractères). Vide : site ouvert à tous. */
  APP_PASSWORD: z
    .string()
    .optional()
    .transform((s) => (s && s.trim() ? s : null))
    .refine((s) => s === null || s.length >= 12, "APP_PASSWORD : au moins 12 caractères (ou vide pour un accès libre)"),
  /** Secret de signature des sessions et du journal d'audit (au moins 32 caractères aléatoires). */
  APP_SECRET: z.string().min(32, "APP_SECRET : au moins 32 caractères"),

  BTC_PROVIDER: z.enum(["mempool"]).default("mempool"),
  BTC_API_BASE: url.default("https://mempool.space/api"),
  BTC_EXPLORER_BASE: url.default("https://mempool.space"),
  BTC_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),

  ETH_PROVIDER: z.enum(["blockscout"]).default("blockscout"),
  ETH_API_BASE: url.default("https://eth.blockscout.com"),
  ETH_EXPLORER_BASE: url.default("https://eth.blockscout.com"),
  BLOCKSCOUT_API_KEY: optionalSecret,
  ETH_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(250),

  LTC_API_BASE: url.default("https://litecoinspace.org/api"),
  LTC_EXPLORER_BASE: url.default("https://litecoinspace.org"),
  LTC_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),

  /** API multi-réseaux de Blockscout (Base, Arbitrum ; Polygon sans clé Etherscan) : exige BLOCKSCOUT_API_KEY. */
  BLOCKSCOUT_MULTICHAIN_BASE: url.default("https://api.blockscout.com"),
  L2_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(250),
  /** Optimism : explorateur Blockscout public d'Optimism, sans clé. */
  OP_API_BASE: url.default("https://explorer.optimism.io"),
  OP_EXPLORER_BASE: url.default("https://explorer.optimism.io"),
  OP_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),
  /** Avalanche C-Chain : API compatible Etherscan de Routescan, sans clé (2 requêtes par seconde, 10 000 par jour). */
  AVAX_API_BASE: url.default("https://api.routescan.io/v2/network/mainnet/evm/43114/etherscan/api"),
  AVAX_EXPLORER_BASE: url.default("https://snowtrace.io"),
  AVAX_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(550),
  /** API V2 d'Etherscan : sert pour Polygon (gratuit chez Etherscan, payant chez Blockscout). Clé gratuite. */
  ETHERSCAN_API_KEY: optionalSecret,
  ETHERSCAN_API_BASE: url.default("https://api.etherscan.io"),
  /** Offre gratuite : 3 appels par seconde. */
  ETHERSCAN_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(400),

  /** BNB Chain : historique par l'API avancée d'Ankr (offre gratuite « Freemium », jeton obligatoire). */
  ANKR_API_KEY: optionalSecret,
  ANKR_API_BASE: url.default("https://rpc.ankr.com/multichain"),
  /** Nœud public officiel de BNB Chain (soldes, détail des transactions), sans clé. */
  BSC_RPC_BASE: url.default("https://bsc-dataseed.bnbchain.org"),
  BSC_EXPLORER_BASE: url.default("https://bscscan.com"),
  BSC_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),

  /** Solana : nœud public officiel (sans clé). Pour un nœud personnel, remplacer l'URL. */
  SOLANA_RPC_BASE: url.default("https://api.mainnet-beta.solana.com"),
  SOLANA_EXPLORER_BASE: url.default("https://explorer.solana.com"),
  SOLANA_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(150),

  /** Dogecoin, Bitcoin Cash, Zcash (partie transparente) : Blockchair, sans clé (30 requêtes par minute, 1 440 par jour). */
  BLOCKCHAIR_API_BASE: url.default("https://api.blockchair.com"),
  BLOCKCHAIR_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(2100),

  /** XRP Ledger : nœud public JSON-RPC à historique complet, sans clé. */
  XRP_RPC_BASE: url.default("https://xrplcluster.com"),
  XRP_EXPLORER_BASE: url.default("https://livenet.xrpl.org"),
  XRP_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),

  /** TON : toncenter.com (API v3). Sans clé : 1 requête par seconde ; clé gratuite facultative (en-tête X-API-Key). */
  TON_API_BASE: url.default("https://toncenter.com/api/v3"),
  TON_EXPLORER_BASE: url.default("https://tonviewer.com"),
  TONCENTER_API_KEY: optionalSecret,
  TON_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(1100),

  TRON_PROVIDER: z.enum(["trongrid"]).default("trongrid"),
  TRON_API_BASE: url.default("https://api.trongrid.io"),
  TRON_EXPLORER_BASE: url.default("https://tronscan.org/#"),
  /** Clé gratuite TronGrid, envoyée dans l'en-tête TRON-PRO-API-KEY. Sans clé : limites plus basses. */
  TRONGRID_API_KEY: optionalSecret,
  TRON_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(350),
  /** Index des adresses publiées par les plateformes (branche « donnees-plateformes » du dépôt). */
  PLATFORMS_DATA_URL: url.default("https://raw.githubusercontent.com/rommekevin-debug/crypto/donnees-plateformes"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const r = schema.safeParse(process.env);
  if (!r.success) {
    const missing = r.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(
      `Configuration incomplète : variables d'environnement invalides ou manquantes (${missing}). Voir .env.example.`,
    );
  }
  cached = r.data;
  return cached;
}

export function isPasswordProtected(): boolean {
  return getEnv().APP_PASSWORD !== null;
}
