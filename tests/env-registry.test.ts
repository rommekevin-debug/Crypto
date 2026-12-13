import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Configuration (variables d'environnement) et choix de la source de chaque réseau. */

vi.mock("server-only", () => ({}));

const SECRET = "s".repeat(32);

/** Modules rechargés à chaque test : la configuration est lue une seule fois puis gardée en mémoire. */
async function load(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
  const env = await import("@/lib/env");
  const registry = await import("@/lib/providers/registry");
  return { ...env, ...registry };
}

beforeEach(() => {
  // Point de départ identique partout : aucune clé, aucun mot de passe.
  for (const k of [
    "APP_PASSWORD",
    "ETHERSCAN_API_KEY",
    "BLOCKSCOUT_API_KEY",
    "ANKR_API_KEY",
    "TRONGRID_API_KEY",
    "TONCENTER_API_KEY",
    "BTC_API_BASE",
    "ETH_API_BASE",
  ])
    vi.stubEnv(k, undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe("configuration", () => {
  it("valeurs par défaut : sources publiques gratuites, site ouvert", async () => {
    const { getEnv, isPasswordProtected } = await load({ APP_SECRET: SECRET });
    const env = getEnv();
    expect(env.BTC_API_BASE).toBe("https://mempool.space/api");
    expect(env.SOLANA_RPC_BASE).toBe("https://api.mainnet-beta.solana.com");
    expect(env.ETHERSCAN_API_KEY).toBeNull();
    expect(isPasswordProtected()).toBe(false);
  });

  it("APP_SECRET absent ou trop court : message en français qui renvoie à .env.example", async () => {
    const { getEnv } = await load({ APP_SECRET: "court" });
    expect(() => getEnv()).toThrow(/Configuration incomplète.*APP_SECRET.*\.env\.example/);
  });

  it("mot de passe : au moins 12 caractères, vide = accès libre", async () => {
    let m = await load({ APP_SECRET: SECRET, APP_PASSWORD: "trop-court" });
    expect(() => m.getEnv()).toThrow(/APP_PASSWORD/);
    m = await load({ APP_SECRET: SECRET, APP_PASSWORD: "   " });
    expect(m.isPasswordProtected()).toBe(false);
    m = await load({ APP_SECRET: SECRET, APP_PASSWORD: "un-mot-de-passe-solide" });
    expect(m.isPasswordProtected()).toBe(true);
  });

  it("nœud personnel : URL acceptée sans la barre finale, clé vide ignorée", async () => {
    const { getEnv } = await load({
      APP_SECRET: SECRET,
      BTC_API_BASE: "https://mon-noeud.example/api///",
      ETHERSCAN_API_KEY: "  ",
    });
    expect(getEnv().BTC_API_BASE).toBe("https://mon-noeud.example/api");
    expect(getEnv().ETHERSCAN_API_KEY).toBeNull();
  });

  it("URL invalide refusée", async () => {
    const { getEnv } = await load({ APP_SECRET: SECRET, ETH_API_BASE: "pas une url" });
    expect(() => getEnv()).toThrow(/ETH_API_BASE/);
  });
});

describe("choix des sources", () => {
  it("réseaux qui demandent une clé gratuite : indisponibles sans elle, avec un message clair", async () => {
    const { chainDisabledReason } = await load({ APP_SECRET: SECRET });
    expect(chainDisabledReason("polygon")).toContain("clé gratuite Etherscan");
    expect(chainDisabledReason("base")).toContain("clé gratuite Blockscout");
    expect(chainDisabledReason("arbitrum")).toContain("clé gratuite Blockscout");
    for (const c of ["bitcoin", "ethereum", "tron", "bsc", "solana", "optimism", "avalanche", "xrp", "ton"] as const)
      expect(chainDisabledReason(c)).toBeNull();
  });

  it("Polygon passe par Etherscan dès que sa clé est configurée", async () => {
    const { chainDisabledReason, getProvider } = await load({ APP_SECRET: SECRET, ETHERSCAN_API_KEY: "cle" });
    expect(chainDisabledReason("polygon")).toBeNull();
    expect(getProvider("polygon").provider.sourceName).toBe("Etherscan (Polygon)");
  });

  it("sans clé Etherscan, Polygon se replie sur Blockscout", async () => {
    const { getProvider } = await load({ APP_SECRET: SECRET, BLOCKSCOUT_API_KEY: "proapi_x" });
    expect(getProvider("polygon").provider.sourceName).toBe("Blockscout (Polygon)");
  });

  it("BNB Chain fonctionne sans clé ; la clé Ankr, si présente, est masquée au journal", async () => {
    let m = await load({ APP_SECRET: SECRET });
    expect(m.getProvider("bsc").provider.sourceName).toMatch(/^Nœud public BNB Chain/);
    expect(m.getProvider("bsc").secrets).toEqual([]);
    m = await load({ APP_SECRET: SECRET, ANKR_API_KEY: "jeton-ankr" });
    expect(m.getProvider("bsc").provider.sourceName).toMatch(/^Ankr et nœud public/);
    expect(m.getProvider("bsc").secrets).toEqual(["jeton-ankr"]);
  });

  it("clés facultatives envoyées en en-tête, jamais ailleurs", async () => {
    const { getProvider } = await load({ APP_SECRET: SECRET, TRONGRID_API_KEY: "t", TONCENTER_API_KEY: "k" });
    expect(getProvider("tron").headers).toEqual({ "TRON-PRO-API-KEY": "t" });
    expect(getProvider("ton").headers).toEqual({ "X-API-Key": "k" });
    expect(getProvider("bitcoin").headers).toEqual({});
  });

  it("une source par réseau, créée une seule fois ; file commune pour les réseaux Blockchair", async () => {
    const { getProvider } = await load({ APP_SECRET: SECRET });
    expect(getProvider("bitcoin")).toBe(getProvider("bitcoin"));
    expect(getProvider("dogecoin").queue).toBe(getProvider("zcash").queue);
    expect(getProvider("dogecoin").queue).toBe(getProvider("bitcoincash").queue);
    expect(getProvider("bitcoin").queue).not.toBe(getProvider("litecoin").queue);
  });
});
