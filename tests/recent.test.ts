import { beforeEach, describe, expect, it } from "vitest";
import { clearRecent, lastSheet, RECENT_MAX, recentSheets, rememberSheet } from "@/lib/local/recent";

/** Stockage du navigateur simulé (les tests tournent sous Node). */
class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe("dernières recherches", () => {
  beforeEach(() => {
    (globalThis as { localStorage?: unknown }).localStorage = new MemoryStorage();
  });

  it("garde la plus récente en tête, sans doublon", () => {
    rememberSheet({ kind: "adresse", chain: "bitcoin", id: "a", ref: "a" });
    rememberSheet({ kind: "transaction", chain: "ethereum", id: "b", ref: "b" });
    rememberSheet({ kind: "adresse", chain: "bitcoin", id: "a", ref: "a" });
    expect(recentSheets().map((r) => r.ref)).toEqual(["a", "b"]);
    expect(lastSheet()?.ref).toBe("a");
  });

  it(`se limite à ${RECENT_MAX} fiches`, () => {
    for (let i = 0; i < RECENT_MAX + 3; i++)
      rememberSheet({ kind: "adresse", chain: "tron", id: `T${i}`, ref: `T${i}` });
    expect(recentSheets()).toHaveLength(RECENT_MAX);
    expect(recentSheets()[0].ref).toBe(`T${RECENT_MAX + 2}`);
  });

  it("reprend l'ancienne dernière fiche, ignore les données abîmées et s'efface", () => {
    localStorage.setItem(
      "kryptoflux:derniere-fiche",
      JSON.stringify({ kind: "adresse", chain: "bitcoin", id: "x", ref: "x", at: "2026-12-01T10:00:00Z" }),
    );
    expect(recentSheets().map((r) => r.ref)).toEqual(["x"]);
    localStorage.setItem("kryptoflux:recherches", "pas du json");
    expect(recentSheets()).toEqual([]);
    rememberSheet({ kind: "adresse", chain: "bitcoin", id: "y", ref: "y" });
    clearRecent();
    expect(recentSheets()).toEqual([]);
  });
});
