import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  findCodes,
  KEY_BYTES,
  platformKey,
  platformLabel,
  RECORD_BYTES,
  SHARD_COUNT,
  shardName,
  split,
} from "@/lib/platforms/format";

vi.mock("server-only", () => ({}));

/** Construit les tranches comme scripts/import-platforms.mts (empreinte SHA-256, tri, 6 octets par adresse). */
function build(entries: [string, number][]): Map<string, Uint8Array> {
  const shards = new Map<number, number[][]>();
  for (const [address, code] of entries) {
    const h = createHash("sha256").update(platformKey(address)).digest();
    const s = (h[0] << 4) | (h[1] >> 4);
    shards.set(s, [...(shards.get(s) ?? []), [...h.subarray(2, 2 + KEY_BYTES), code]]);
  }
  const out = new Map<string, Uint8Array>();
  for (const [s, recs] of shards) {
    recs.sort((a, b) => {
      for (let i = 0; i < RECORD_BYTES; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    });
    out.set(`t/${shardName(s)}.bin`, Uint8Array.from(recs.flat()));
  }
  return out;
}

const BINANCE_TRON_DEPOT = "TPBM61eCb94d51m3jZxW1FXj3socMjP7w7"; // liste officielle Binance du 2026-12-01
const BINANCE_ETH_DEPOT = "0x79041813eedee1cec81409b84cc8d3e9ab3cdb4a";
const OKX_TRON = "T9yViTH9SkW5EZMpx7kQoQKiWSEeUu4xvo"; // liste officielle OKX du 2026-11-01

describe("index des plateformes : format", () => {
  it("forme canonique : 0x et bech32 en minuscules, base58 inchangé", () => {
    expect(platformKey("0x79041813EEDEE1cec81409b84cc8d3e9ab3cdb4a")).toBe(BINANCE_ETH_DEPOT);
    expect(platformKey("BC1QA49CTL3TEJED67XQ7VAR6VVFJQ6CFR54ADY55W")).toBe(
      "bc1qa49ctl3tejed67xq7var6vvfjq6cfr54ady55w",
    );
    expect(platformKey(BINANCE_TRON_DEPOT)).toBe(BINANCE_TRON_DEPOT);
  });

  it("tranche sur 12 bits, clé de 5 octets", async () => {
    const h = new Uint8Array(createHash("sha256").update("x").digest());
    const { shard, key } = split(h);
    expect(shard).toBeLessThan(SHARD_COUNT);
    expect(key).toHaveLength(KEY_BYTES);
    expect(shardName(0)).toBe("000");
    expect(shardName(4095)).toBe("fff");
  });

  it("recherche binaire : retrouve chaque adresse et ses codes, pas les autres", async () => {
    const many: [string, number][] = Array.from({ length: 3000 }, (_, i) => [
      `T${String(i).padStart(33, "A")}`,
      1 + (i % 3),
    ]);
    const files = build([...many, [BINANCE_TRON_DEPOT, 1], [BINANCE_TRON_DEPOT, 3]]);
    const lookup = (a: string) => {
      const { shard, key } = split(new Uint8Array(createHash("sha256").update(platformKey(a)).digest()));
      const buf = files.get(`t/${shardName(shard)}.bin`) ?? new Uint8Array();
      return findCodes(buf, key);
    };
    expect(lookup(BINANCE_TRON_DEPOT).sort()).toEqual([1, 3]);
    expect(lookup(many[1234][0])).toEqual([many[1234][1]]);
    expect(lookup("TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE")).toEqual([]);
  });

  it("libellés courts", () => {
    expect(platformLabel("Binance", "depot")).toBe("Binance — adresse de dépôt d'un client");
    expect(platformLabel("KuCoin", "portefeuille")).toBe("KuCoin — portefeuille de la plateforme");
    expect(platformLabel("OKX", "plateforme")).toBe("OKX — adresse de la plateforme");
  });
});

describe("index des plateformes : recherche sur le serveur", () => {
  const manifest = {
    version: 1,
    generatedAt: "2026-12-10T05:41:00.000Z",
    shardBits: 12,
    recordBytes: 6,
    codes: [
      { code: 1, platform: "Binance", kind: "depot", source: "binance-por" },
      { code: 3, platform: "OKX", kind: "plateforme", source: "okx-por" },
    ],
    sources: [
      {
        id: "binance-por",
        name: "Binance — preuve de réserves (liste officielle)",
        url: "https://www.binance.com/en/proof-of-reserves",
        publishedAt: "2026-12-01",
        fetchedAt: "2026-12-10T05:41:00.000Z",
        count: 2,
        sha256: "x",
      },
      {
        id: "okx-por",
        name: "OKX — preuve de réserves",
        url: "https://www.okx.com/en-us/proof-of-reserves/download",
        publishedAt: "2026-11-01",
        fetchedAt: "2026-12-10T05:41:00.000Z",
        count: 1,
        sha256: "y",
      },
    ],
    total: 3,
  };
  const files = build([
    [BINANCE_TRON_DEPOT, 1],
    [BINANCE_ETH_DEPOT, 1],
    [OKX_TRON, 3],
  ]);
  const requested: string[] = [];

  beforeEach(() => {
    vi.resetModules();
    requested.length = 0;
    process.env.APP_SECRET = "s".repeat(40);
    process.env.PLATFORMS_DATA_URL = "https://donnees.example/plateformes";
    vi.stubGlobal("fetch", async (url: string) => {
      const path = url.replace("https://donnees.example/plateformes/", "");
      requested.push(path);
      if (path === "manifest.json") return new Response(JSON.stringify(manifest));
      const f = files.get(path);
      return new Response(f ? f.slice() : null, { status: 200 });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("adresse de dépôt Binance (Tron) et adresse OKX : étiquette établie, source officielle", async () => {
    const { findPlatformLabels } = await import("@/lib/platforms/lookup");
    const r = await findPlatformLabels("tron", [BINANCE_TRON_DEPOT, OKX_TRON, "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE"]);
    expect(r.unavailable).toBe(false);
    expect(r.labels[BINANCE_TRON_DEPOT][0]).toMatchObject({
      label: "Binance — adresse de dépôt d'un client",
      category: "plateforme",
      certainty: "etabli",
      provenanceVerified: true,
      publishedAt: "2026-12-01",
    });
    expect(r.labels[OKX_TRON][0].label).toBe("OKX — adresse de la plateforme");
    expect(Object.keys(r.labels)).toHaveLength(2);
    // Seules les tranches utiles sont téléchargées : jamais l'adresse elle-même.
    expect(requested.every((p) => p === "manifest.json" || /^t\/[0-9a-f]{3}\.bin$/.test(p))).toBe(true);
    expect(requested.join(" ")).not.toContain(BINANCE_TRON_DEPOT);
  });

  it("adresse 0x : reconnue quelle que soit la casse et sur un réseau compatible", async () => {
    const { findPlatformLabels } = await import("@/lib/platforms/lookup");
    const r = await findPlatformLabels("bsc", ["0x79041813EeDee1cEC81409b84cC8d3E9ab3CDb4a"]);
    expect(r.labels["0x79041813EeDee1cEC81409b84cC8d3E9ab3CDb4a"][0].label).toMatch(/^Binance/);
  });

  it("index injoignable : signalé, aucune conclusion", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const { findPlatformLabels } = await import("@/lib/platforms/lookup");
    const r = await findPlatformLabels("tron", [BINANCE_TRON_DEPOT]);
    expect(r).toEqual({ labels: {}, unavailable: true });
  });
});
