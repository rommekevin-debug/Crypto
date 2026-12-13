import { describe, expect, it } from "vitest";
import { PLATFORMS } from "@/lib/help/platforms";
import { buildRequest, candidates } from "@/lib/requisition/build";

const DEP = "TJCVx7CpWQmahttvdbQAHpToEHMJhZcdk9";
const project = {
  addresses: [
    { chain: "tron" as const, address: DEP, labels: [{ label: "Binance (dépôt)", category: "plateforme" }] },
    { chain: "tron" as const, address: "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81", labels: [] },
  ],
  flows: [
    {
      chain: "tron" as const,
      to: DEP,
      txid: "abc",
      time: "2026-01-02T03:04:05.000Z",
      raw: "1500000",
      decimals: 6,
      asset: "USDT",
    },
  ],
};

describe("réquisition", () => {
  it("coche d'office les adresses de plateforme et rattache les flux entrants", () => {
    const c = candidates(project, null);
    expect(c[0]).toMatchObject({ ref: `tron:${DEP}`, suggested: true, label: "Binance (dépôt)" });
    expect(c[0].item.movements).toHaveLength(1);
    expect(c[1].suggested).toBe(false);
  });

  it("l'adresse transmise par une fiche est cochée", () => {
    const c = candidates(project, { chain: "tron", address: "TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81" });
    expect(c.filter((x) => x.suggested)).toHaveLength(2);
    expect(candidates(null, { chain: "ethereum", address: "0xabc" })).toEqual([
      expect.objectContaining({ suggested: true, ref: "ethereum:0xabc" }),
    ]);
  });

  it("texte français : cadre, transaction, montant, demandes", () => {
    const t = buildRequest({
      kind: "plateforme",
      lang: "fr",
      recipient: "Binance",
      unit: "",
      officer: "",
      procedure: "2026/123",
      frame: "flagrance",
      offence: "",
      date: "2026-12-03",
      items: candidates(project, null)
        .slice(0, 1)
        .map((c) => c.item),
    });
    expect(t).toContain("article 60-1");
    expect(t).toContain("2026/123");
    expect(t).toContain(DEP);
    expect(t).toContain("1,5 USDT");
    expect(t).toContain("2026-01-02 03:04:05 UTC");
    expect(t).toContain("[qualification]");
  });

  it("demande de gel en anglais", () => {
    const t = buildRequest({
      kind: "gel",
      lang: "en",
      asset: "USDT",
      recipient: "Tether",
      unit: "",
      officer: "",
      procedure: "",
      frame: "instruction",
      offence: "fraud",
      date: "2026-12-03",
      items: [],
    });
    expect(t).toContain("issuer of USDT");
    expect(t).toContain("article 99-3");
  });

  it("annuaire : aucun lien inventé (https officiel ou null)", () => {
    for (const p of PLATFORMS) if (p.url) expect(p.url).toMatch(/^https:\/\/(www\.|help\.)?[a-z]+\.com\//);
  });
});
