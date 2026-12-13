import { describe, expect, it } from "vitest";
import { RateLimitedError, UpstreamNotFoundError } from "@/lib/http/errors";
import { type AuditEntry, type CacheStore, createHttpGetter, redactUrl, sha256Hex } from "@/lib/http/fetcher";
import { fetchWithBackoff, parseRetryAfter, ProviderQueue } from "@/lib/http/ratelimit";

const noSleep = async () => {};

function memoryCache() {
  const archive = new Map<string, string>();
  const entries = new Map<string, { sha: string; at: string }>();
  const store: CacheStore = {
    async get(k) {
      const e = entries.get(k);
      return e ? { text: archive.get(e.sha)!, responseSha256: e.sha, fetchedAt: e.at } : null;
    },
    async archive(text, sha) {
      archive.set(sha, text);
    },
    async put(e) {
      entries.set(e.cacheKey, { sha: e.responseSha256, at: "2026-12-03T00:00:00.000Z" });
    },
  };
  return { store, archive, entries };
}

describe("temporisation progressive", () => {
  it("réessaie après un 429 en doublant le délai, puis réussit", async () => {
    const delays: number[] = [];
    let n = 0;
    const res = await fetchWithBackoff(async () => (++n < 3 ? new Response("", { status: 429 }) : new Response("ok")), {
      source: "test",
      sleep: async (ms) => void delays.push(ms),
    });
    expect(await res.text()).toBe("ok");
    expect(delays).toEqual([1000, 2000]);
  });

  it("respecte l'en-tête Retry-After", async () => {
    const delays: number[] = [];
    let n = 0;
    await fetchWithBackoff(
      async () => (++n < 2 ? new Response("", { status: 429, headers: { "retry-after": "3" } }) : new Response("ok")),
      { source: "test", sleep: async (ms) => void delays.push(ms) },
    );
    expect(delays).toEqual([3000]);
  });

  it("abandonne avec un message clair après plusieurs refus", async () => {
    const p = fetchWithBackoff(async () => new Response("", { status: 429 }), {
      source: "mempool.space",
      sleep: noSleep,
    });
    await expect(p).rejects.toBeInstanceOf(RateLimitedError);
    await expect(p).rejects.toThrow(/mempool\.space.*limite.*Patientez/);
  });

  it("détection de limite non standard (ex. 403 TronGrid)", async () => {
    let n = 0;
    const res = await fetchWithBackoff(
      async () => (++n < 2 ? new Response("frequency limit", { status: 403 }) : new Response("ok")),
      {
        source: "t",
        sleep: noSleep,
        isRateLimited: (r) => r.status === 403,
      },
    );
    expect(res.status).toBe(200);
  });

  it("erreur 500 passagère (constatée sur Blockscout) : nouvel essai", async () => {
    let n = 0;
    const res = await fetchWithBackoff(
      async () => (++n < 2 ? new Response("Internal server error", { status: 500 }) : new Response("ok")),
      {
        source: "t",
        sleep: noSleep,
      },
    );
    expect(res.status).toBe(200);
  });

  it("erreur 500 persistante : la réponse d'erreur est rendue après les essais", async () => {
    let n = 0;
    const res = await fetchWithBackoff(async () => (n++, new Response("", { status: 500 })), {
      source: "t",
      sleep: noSleep,
    });
    expect(res.status).toBe(500);
    expect(n).toBe(4);
  });

  it("filtre TronGrid : 403 « frequency limit » = limite, autre 403 = refus", async () => {
    const isLimited = async (res: Response) => res.status === 403 && /frequency|limit/i.test(await res.clone().text());
    await expect(
      fetchWithBackoff(async () => new Response("frequency limit exceeded", { status: 403 }), {
        source: "TronGrid",
        sleep: noSleep,
        isRateLimited: isLimited,
      }),
    ).rejects.toBeInstanceOf(RateLimitedError);
    const r = await fetchWithBackoff(async () => new Response("forbidden", { status: 403 }), {
      source: "TronGrid",
      sleep: noSleep,
      isRateLimited: isLimited,
    });
    expect(r.status).toBe(403);
    expect(await r.text()).toBe("forbidden");
  });

  it("Retry-After au format date", () => {
    expect(parseRetryAfter("Thu, 03 Dec 2026 10:00:10 GMT", Date.parse("2026-12-03T10:00:00Z"))).toBe(10000);
    expect(parseRetryAfter(null)).toBeNull();
  });
});

describe("file d'attente par source", () => {
  it("espace les requêtes d'au moins l'intervalle minimal", async () => {
    let clock = 0;
    const waits: number[] = [];
    const q = new ProviderQueue(
      250,
      async (ms) => {
        waits.push(ms);
        clock += ms;
      },
      () => clock,
    );
    await Promise.all([q.run(async () => 1), q.run(async () => 2), q.run(async () => 3)]);
    expect(waits).toEqual([250, 250]);
  });

  it("une erreur ne bloque pas la file", async () => {
    const q = new ProviderQueue(0, noSleep);
    await expect(
      q.run(async () => {
        throw new Error("x");
      }),
    ).rejects.toThrow("x");
    await expect(q.run(async () => "suite")).resolves.toBe("suite");
  });
});

describe("client HTTP : cache, archive et journal d'audit", () => {
  const body = '{"ok":true}';

  it("1er appel : réseau + archive + journal ; 2e appel : cache + journal", async () => {
    const { store, archive } = memoryCache();
    const audit: AuditEntry[] = [];
    let netCalls = 0;
    const http = createHttpGetter({
      cache: store,
      audit: { log: async (e) => void audit.push(e) },
      queue: new ProviderQueue(0, noSleep),
      source: "test",
      chain: "bitcoin",
      sleep: noSleep,
      fetchImpl: (async () => {
        netCalls++;
        return new Response(body);
      }) as typeof fetch,
    });
    const url = "https://api.test/x?apikey=SECRET&a=1";
    expect(await http.getJson(url, { ttlSeconds: 60, address: "addr" })).toEqual({ ok: true });
    expect(await http.getJson(url, { ttlSeconds: 60, address: "addr" })).toEqual({ ok: true });
    expect(netCalls).toBe(1);
    expect(archive.get(sha256Hex(body))).toBe(body);
    expect(audit).toHaveLength(2);
    expect(audit[0]).toMatchObject({
      fromCache: false,
      httpStatus: 200,
      responseSha256: sha256Hex(body),
      address: "addr",
    });
    expect(audit[1]).toMatchObject({ fromCache: true, responseSha256: sha256Hex(body) });
    // La clé d'API n'apparaît jamais dans ce qui est stocké.
    expect(JSON.stringify(audit)).not.toContain("SECRET");
  });

  it("404 : journalisé puis erreur « introuvable »", async () => {
    const { store } = memoryCache();
    const audit: AuditEntry[] = [];
    const http = createHttpGetter({
      cache: store,
      audit: { log: async (e) => void audit.push(e) },
      queue: new ProviderQueue(0, noSleep),
      source: "test",
      chain: "ethereum",
      sleep: noSleep,
      fetchImpl: (async () => new Response('{"message":"Not found"}', { status: 404 })) as typeof fetch,
    });
    await expect(http.getJson("https://api.test/y", { ttlSeconds: 1, address: "a" })).rejects.toBeInstanceOf(
      UpstreamNotFoundError,
    );
    expect(audit[0].httpStatus).toBe(404);
  });

  it("masque les clés dans les URL", () => {
    expect(redactUrl("https://a.b/c?apikey=s&x=1&token=t")).toBe("https://a.b/c?apikey=***&x=1&token=***");
  });

  it("SHA-256 de référence", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("Messages d'erreur des sources : toujours en français", () => {
  it("traduit les cas connus et masque l'anglais inconnu", async () => {
    const { frenchDetail, UpstreamError } = await import("@/lib/http/errors");
    expect(
      frenchDetail(
        'Transaction version (1) is not supported by the requesting client. Please try the request again with the following configuration parameter: "maxSupportedTransactionVersion": 1',
      ),
    ).toBe("format de donnée non pris en charge par la source");
    expect(frenchDetail("Max rate limit reached")).toBe("limite de requêtes de la source atteinte");
    expect(frenchDetail("Invalid API Key")).toBe("clé d'accès absente, invalide ou refusée");
    expect(frenchDetail("Something odd happened to the node")).toBe("erreur technique signalée par la source");
    expect(frenchDetail("réponse dans un format inattendu")).toBe("réponse dans un format inattendu");
    expect(new UpstreamError("X", null, "Too many requests for a specific RPC call").message).not.toMatch(/Too many/);
  });
});
