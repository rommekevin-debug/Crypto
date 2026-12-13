import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Chain } from "@/lib/chains/types";
import { UpstreamError, ValidationError } from "@/lib/http/errors";
import { ProviderQueue } from "@/lib/http/ratelimit";
import type { AddressSummary, ChainActivity, ChainProvider, TxDetail } from "@/lib/providers/types";

/*
 * Consultation côté serveur (fiche adresse, recherche par txid, analyse multi-réseaux) avec des sources
 * simulées : on vérifie le contrôle des entrées, le repli d'un réseau à l'autre et la fusion des étiquettes.
 */

vi.mock("server-only", () => ({}));

const sources: Partial<Record<Chain, Partial<ChainProvider>>> = {};
const disabled: Partial<Record<Chain, string>> = {};

vi.mock("@/lib/providers/registry", () => ({
  chainDisabledReason: (c: Chain) => disabled[c] ?? null,
  getProvider: (c: Chain) => {
    const provider = sources[c];
    if (!provider) throw new Error(`source ${c} non simulée`);
    return {
      provider: { sourceName: `Source ${c}`, assets: [], ...provider },
      queue: new ProviderQueue(0),
      headers: {},
    };
  },
}));
vi.mock("@/lib/platforms/lookup", () => ({
  findPlatformLabels: async () => ({ labels: {}, unavailable: true }),
}));
vi.mock("@/lib/labels/community-lookup", () => ({
  findCommunityLabels: async () => ({ labels: {}, unavailable: false }),
}));

const BTC_SANCTIONED = "123WBUDmSJv4GctdVEz6Qq6z8nXSKrJ4KX";
const EVM = "0x52908400098527886E0F7030069857D2E4169EE7";
const TXID = "a".repeat(64);

const summary = (chain: Chain, address: string): AddressSummary => ({
  chain,
  address,
  balances: [],
  txCount: 3,
  tokenTransferCount: null,
  firstSeen: null,
  lastSeen: null,
  firstSeenNote: null,
  isContract: false,
  providerTags: [],
  explorerUrl: "x",
});

const lookup = () => import("@/lib/service/lookup");

beforeEach(() => {
  vi.stubEnv("APP_SECRET", "s".repeat(32));
  for (const k of Object.keys(sources)) delete sources[k as Chain];
  for (const k of Object.keys(disabled)) delete disabled[k as Chain];
});
afterEach(() => vi.unstubAllEnvs());

describe("fiche adresse", () => {
  it("adresse non reconnue : erreur de saisie, aucune source interrogée", async () => {
    const { getAddressSheet } = await lookup();
    await expect(getAddressSheet("pas une adresse", false)).rejects.toBeInstanceOf(ValidationError);
  });

  it("adresse sanctionnée : étiquette OFAC jointe, listes des plateformes signalées indisponibles", async () => {
    sources.bitcoin = { getAddressSummary: async (a) => summary("bitcoin", a) };
    const { getAddressSheet } = await lookup();
    const { result, raw } = await getAddressSheet(BTC_SANCTIONED, false);
    expect(result.summary.txCount).toBe(3);
    expect(result.source).toBe("Source bitcoin");
    expect(result.labels[0]).toMatchObject({ category: "sanction" });
    expect(result.platformsUnavailable).toBe(true);
    expect(result.communityUnavailable).toBe(false);
    expect(raw).toEqual({});
  });

  it("réseau désactivé (clé manquante) : son message est renvoyé tel quel", async () => {
    disabled.ethereum = "Clé manquante.";
    const { getAddressSheet } = await lookup();
    await expect(getAddressSheet(EVM, false)).rejects.toThrow("Clé manquante.");
  });
});

describe("recherche par identifiant de transaction", () => {
  it("un réseau injoignable n'arrête pas les essais sur les suivants", async () => {
    const tx = { chain: "tron", txid: TXID, movements: [] } as unknown as TxDetail;
    sources.bitcoin = {
      getTransaction: async () => {
        throw new UpstreamError("Source bitcoin", 503, "indisponible");
      },
    };
    sources.tron = { getTransaction: async () => tx };
    const { getTransaction } = await lookup();
    const { result } = await getTransaction(TXID, false);
    expect(result.tx).toBe(tx);
    expect(result.unavailable).toEqual(["bitcoin"]);
    expect(result.tried).toEqual(["tron"]);
  });

  it("identifiant mal formé : message en français", async () => {
    const { getTransaction } = await lookup();
    await expect(getTransaction("123", false)).rejects.toThrow(/Identifiant de transaction non reconnu/);
  });
});

describe("analyse d'une adresse 0x sur tous les réseaux compatibles Ethereum", () => {
  it("chaque réseau est actif, vide, indisponible ou en erreur ; jamais compté vide à tort", async () => {
    const activity = (active: boolean): ChainActivity => ({ active, balances: [], txCount: active ? 1 : 0 });
    sources.ethereum = { getActivity: async () => activity(true) };
    sources.bsc = { getActivity: async () => activity(false) };
    sources.optimism = {
      getActivity: async () => {
        throw new UpstreamError("Source optimism", 503, "indisponible");
      },
    };
    sources.avalanche = {}; // analyse rapide non prise en charge
    disabled.polygon = "Polygon : clé manquante.";
    disabled.base = "Base : clé manquante.";
    disabled.arbitrum = "Arbitrum : clé manquante.";
    const { scanEvmNetworks } = await lookup();
    const { result } = await scanEvmNetworks(EVM, false);
    const by = Object.fromEntries(result.networks.map((n) => [n.chain, n]));
    expect(by.ethereum).toMatchObject({ status: "actif", txCount: 1 });
    expect(by.bsc).toMatchObject({ status: "vide" });
    expect(by.optimism).toMatchObject({ status: "erreur" });
    expect(by.avalanche).toMatchObject({ status: "indisponible" });
    expect(by.polygon).toMatchObject({ status: "indisponible", reason: "Polygon : clé manquante." });
  });

  it("refuse une adresse qui n'est pas 0x", async () => {
    const { scanEvmNetworks } = await lookup();
    await expect(scanEvmNetworks(BTC_SANCTIONED, false)).rejects.toThrow(/adresses 0x/);
  });
});

describe("liste des transactions : contrôle des entrées", () => {
  const input = {
    address: BTC_SANCTIONED,
    asset: "native",
    cursor: null,
    from: null,
    to: null,
    minAmount: null,
    archiveRaw: false,
  };

  it("actif non proposé par la source", async () => {
    sources.bitcoin = { assets: [{ id: "native", label: "BTC", contract: null, decimals: 8 }] };
    const { getTransfers } = await lookup();
    await expect(getTransfers({ ...input, asset: "USDT" })).rejects.toThrow("Actif non proposé");
  });

  it("dates inversées", async () => {
    sources.bitcoin = { assets: [{ id: "native", label: "BTC", contract: null, decimals: 8 }] };
    const { getTransfers } = await lookup();
    await expect(getTransfers({ ...input, from: "2026-02-01", to: "2026-01-01" })).rejects.toThrow(
      "La date de début est postérieure à la date de fin.",
    );
  });
});

describe("fusion des étiquettes", () => {
  it("une plateforme qui publie elle-même l'adresse remplace les étiquettes plateforme non vérifiées", async () => {
    const { mergeLabels } = await lookup();
    const official = [
      { category: "plateforme" as const, provenanceVerified: true, label: "Binance (liste officielle)" },
    ];
    const others = [
      { category: "plateforme" as const, provenanceVerified: false, label: "Binance 14 (liste communautaire)" },
      { category: "arnaque" as const, provenanceVerified: false, label: "Signalée pour arnaque" },
      { category: "sanction" as const, provenanceVerified: true, label: "OFAC" },
    ];
    expect(mergeLabels(official, others).map((l) => l.label)).toEqual([
      "OFAC",
      "Binance (liste officielle)",
      "Signalée pour arnaque",
    ]);
    expect(mergeLabels([], others)).toHaveLength(3);
  });
});
