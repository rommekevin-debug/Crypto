import { describe, expect, it } from "vitest";
import { type AuditRecord, signRecord, verifyRecord } from "@/lib/audit/record";
import { createSessionToken, passwordMatches, tooManyAttempts, verifySessionToken } from "@/lib/auth/session";
import { ConsultationCollector, MemoryCache } from "@/lib/http/collector";
import { visitorLimited } from "@/lib/http/visitor";

const SECRET = "s".repeat(40);
const base = {
  v: 1 as const,
  id: "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  action: "consultation" as const,
  at: "2026-12-03T10:00:00.000Z",
  chain: "bitcoin" as const,
  address: "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
  source: "mempool.space",
  requestUrl: "https://mempool.space/api/address/x",
  httpStatus: 200,
  sha256: "a".repeat(64),
  fetchedAt: null,
  fromCache: false,
};

describe("journal signé", () => {
  it("vérifie un enregistrement intact", () => {
    expect(verifyRecord(SECRET, signRecord(SECRET, base))).toBe(true);
  });
  it("détecte toute modification d'un champ", () => {
    const r = signRecord(SECRET, base);
    expect(verifyRecord(SECRET, { ...r, at: "2026-12-04T10:00:00.000Z" })).toBe(false);
    expect(verifyRecord(SECRET, { ...r, address: "bc1qautre" })).toBe(false);
    expect(verifyRecord(SECRET, { ...r, fromCache: true })).toBe(false);
  });
  it("refuse une signature faite avec un autre secret", () => {
    expect(verifyRecord(SECRET, signRecord("t".repeat(40), base))).toBe(false);
  });
});

describe("session", () => {
  it("jeton valide puis expiré", () => {
    const t = createSessionToken(SECRET, 0, 60);
    expect(verifySessionToken(SECRET, t, 30_000)).toBe(true);
    expect(verifySessionToken(SECRET, t, 61_000)).toBe(false);
  });
  it("jeton falsifié ou autre secret refusé", () => {
    const t = createSessionToken(SECRET, 0, 60);
    expect(verifySessionToken(SECRET, t.replace("v1.60", "v1.99"), 0)).toBe(false);
    expect(verifySessionToken("x".repeat(40), t, 0)).toBe(false);
    expect(verifySessionToken(SECRET, undefined, 0)).toBe(false);
    expect(verifySessionToken(SECRET, "n'importe quoi", 0)).toBe(false);
  });
  it("mot de passe", () => {
    expect(passwordMatches(SECRET, "motdepasse-long", "motdepasse-long")).toBe(true);
    expect(passwordMatches(SECRET, "motdepasse-long", "motdepasse-lonG")).toBe(false);
  });
  it("limite les tentatives de connexion", () => {
    const key = `ip-${Math.random()}`;
    for (let i = 0; i < 10; i++) expect(tooManyAttempts(key, 0)).toBe(false);
    expect(tooManyAttempts(key, 0)).toBe(true);
    expect(tooManyAttempts(key, 16 * 60_000)).toBe(false);
  });
  it("limite les requêtes par visiteur", () => {
    const key = `v-${Math.random()}`;
    for (let i = 0; i < 60; i++) expect(visitorLimited(key, 0)).toBe(false);
    expect(visitorLimited(key, 0)).toBe(true);
    expect(visitorLimited(key, 61_000)).toBe(false);
  });
});

describe("collecteur de consultations", () => {
  it("signe chaque consultation et archive la réponse brute", async () => {
    const c = new ConsultationCollector(SECRET, new MemoryCache());
    await c.cache().archive("{}", "b".repeat(64));
    await c.audit().log({
      action: "consultation",
      cacheKey: "k",
      chain: "ethereum",
      address: "0xabc",
      source: "Blockscout",
      requestUrl: "https://eth.blockscout.com/api/v2/addresses/0xabc",
      httpStatus: 200,
      responseSha256: "b".repeat(64),
      cachedAt: null,
      fromCache: false,
    });
    expect(c.raw["b".repeat(64)]).toBe("{}");
    expect(c.records).toHaveLength(1);
    expect(verifyRecord(SECRET, c.records[0] as AuditRecord)).toBe(true);
  });
  it("cache mémoire : expiration et taille maximale", () => {
    const m = new MemoryCache(10);
    m.put("k1", "h1", "123456", 60, 0);
    expect(m.get("k1", 1000)?.text).toBe("123456");
    expect(m.get("k1", 61_000)).toBeNull();
    m.put("k2", "h2", "abcdef", 60, 0); // dépasse 10 octets : k1 évincé
    expect(m.get("k1", 0)).toBeNull();
    expect(m.get("k2", 0)?.text).toBe("abcdef");
  });
});
