import "server-only";
import { z } from "zod";

const url = z.string().url().transform((s) => s.replace(/\/+$/, ""));
const optionalSecret = z
  .string()
  .optional()
  .transform((s) => (s && s.trim() ? s.trim() : null));

const schema = z.object({
  SUPABASE_URL: url,
  /** Clé publique du projet (« anon » ou « publishable »). Utilisée côté serveur uniquement. */
  SUPABASE_ANON_KEY: z.string().min(20),
  /** Adresse publique du site, ex. https://mon-traceur.vercel.app */
  SITE_URL: url,
  /** Liste d'e-mails autorisés à se connecter, séparés par des virgules. */
  ALLOWED_EMAILS: z
    .string()
    .optional()
    .transform((s) =>
      (s ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    ),

  BTC_PROVIDER: z.enum(["mempool"]).default("mempool"),
  BTC_API_BASE: url.default("https://mempool.space/api"),
  BTC_EXPLORER_BASE: url.default("https://mempool.space"),
  BTC_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(300),

  ETH_PROVIDER: z.enum(["blockscout"]).default("blockscout"),
  ETH_API_BASE: url.default("https://eth.blockscout.com"),
  ETH_EXPLORER_BASE: url.default("https://eth.blockscout.com"),
  BLOCKSCOUT_API_KEY: optionalSecret,
  ETH_MIN_INTERVAL_MS: z.coerce.number().int().min(0).default(250),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const r = schema.safeParse(process.env);
  if (!r.success) {
    const missing = r.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Configuration incomplète : variables d'environnement invalides ou manquantes (${missing}). Voir .env.example.`);
  }
  cached = r.data;
  return cached;
}
