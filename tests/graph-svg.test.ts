import { describe, expect, it } from "vitest";
import { buildGraphSvg } from "@/lib/graph/svg";
import type { Flow } from "@/lib/local/model";

const f = (from: string, to: string, certainty: Flow["certainty"]): Flow => ({
  id: crypto.randomUUID(),
  kind: "transaction",
  highlight: false,
  chain: "tron",
  from,
  to,
  txid: "t",
  asset: "USDT",
  contract: null,
  raw: "1500000",
  decimals: 6,
  time: "2026-01-01T00:00:00.000Z",
  explorerUrl: null,
  detail: "",
  certainty,
  note: "",
  addedAt: "2026-01-01T00:00:00.000Z",
});

describe("image du graphe", () => {
  it("SVG autonome : cases, flèches colorées, libellés échappés", () => {
    const svg = buildGraphSvg({
      flows: [f("TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "TBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "hypothese")],
      positions: {},
      title: "Dossier <2026/1>",
      labelOf: (_, a) => (a.startsWith("TB") ? "Binance & co" : null),
      notice: "Note.",
    });
    expect(svg).toMatch(/^<svg xmlns/);
    expect(svg).toContain("Dossier &lt;2026/1&gt;");
    expect(svg).toContain("Binance &amp; co");
    expect(svg).toContain("1,5 USDT");
    expect(svg).toContain('stroke-dasharray="2 4"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });
  it("graphe vide : rien", () => {
    expect(buildGraphSvg({ flows: [], positions: {}, title: "", labelOf: () => null, notice: "" })).toBe("");
  });
});
