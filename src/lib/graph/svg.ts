import { CHAIN_LABELS, type Chain } from "@/lib/chains/types";
import { formatFr } from "@/lib/amounts";
import type { Flow, Project } from "@/lib/local/model";
import { layout, nodeId } from "./flows";

/**
 * Image autonome du graphe (SVG), pour l'insérer dans un procès-verbal ou un message.
 * Couleurs fixes (fond blanc), police système : aucune ressource externe.
 */
const COLORS = { etabli: "#2459e8", probable: "#a76a00", hypothese: "#7a3de0" } as const;
const DASH = { etabli: "", probable: "8 5", hypothese: "2 4" } as const;
const RANK = { etabli: 0, probable: 1, hypothese: 2 } as const;
const W = 250;
const H = 62;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const shortAddr = (a: string) => (a.length > 20 ? `${a.slice(0, 9)}…${a.slice(-7)}` : a);
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function total(list: Flow[]): string {
  const sums = new Map<string, { raw: bigint; decimals: number }>();
  for (const f of list) {
    if (!f.asset || f.raw === null || f.decimals === null) continue;
    const k = `${f.asset}|${f.decimals}`;
    const cur = sums.get(k) ?? { raw: BigInt(0), decimals: f.decimals };
    cur.raw += BigInt(f.raw);
    sums.set(k, cur);
  }
  return [...sums.entries()]
    .map(([k, v]) => `${formatFr(v.raw.toString(), v.decimals)} ${k.split("|")[0]}`)
    .join(" + ");
}

export interface SvgInput {
  flows: Flow[];
  positions: Project["positions"];
  title: string;
  /** Libellé d'une adresse (étiquette du dossier ou publique), ou null. */
  labelOf: (chain: Chain, address: string) => string | null;
  notice: string;
}

export function buildGraphSvg({ flows, positions, title, labelOf, notice }: SvgInput): string {
  const nodes = layout(flows, positions, 380, 120);
  if (nodes.length === 0) return "";
  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const pad = 40;
  const top = 56;
  const pos = new Map(nodes.map((n) => [n.id, { x: n.x - minX + pad, y: n.y - minY + top + pad }]));
  const width = Math.max(Math.max(...[...pos.values()].map((p) => p.x)) + W + pad, 860);
  const height = Math.max(...[...pos.values()].map((p) => p.y)) + H + pad + 110;

  const pairs = new Map<string, Flow[]>();
  for (const f of flows) {
    const k = `${nodeId(f.chain, f.from)}>${nodeId(f.chain, f.to)}`;
    pairs.set(k, [...(pairs.get(k) ?? []), f]);
  }

  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">`,
    `<defs>${(Object.keys(COLORS) as (keyof typeof COLORS)[])
      .map(
        (c) =>
          `<marker id="m-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${COLORS[c]}"/></marker>`,
      )
      .join("")}</defs>`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<text x="${pad}" y="34" font-size="18" font-weight="600" fill="#111">${esc(title)}</text>`,
  );

  for (const [k, list] of pairs) {
    const [s, t] = k.split(">");
    const a = pos.get(s);
    const b = pos.get(t);
    if (!a || !b) continue;
    const c = list.reduce<keyof typeof COLORS>((w, f) => (RANK[f.certainty] > RANK[w] ? f.certainty : w), "etabli");
    const x1 = a.x + W;
    const y1 = a.y + H / 2;
    let x2 = b.x;
    const y2 = b.y + H / 2;
    let d: string;
    if (s === t) continue;
    if (x2 > x1) d = `M${x1} ${y1} C${x1 + 60} ${y1} ${x2 - 60} ${y2} ${x2} ${y2}`;
    else {
      // Retour en arrière (cycle) : arc par-dessous.
      x2 = b.x + W / 2;
      const yb = Math.max(a.y, b.y) + H + 50;
      d = `M${a.x + W / 2} ${a.y + H} C${a.x + W / 2} ${yb} ${x2} ${yb} ${x2} ${b.y + H}`;
    }
    out.push(
      `<path d="${d}" fill="none" stroke="${COLORS[c]}" stroke-width="2" ${DASH[c] ? `stroke-dasharray="${DASH[c]}"` : ""} marker-end="url(#m-${c})"/>`,
    );
    const label = [total(list), list.length > 1 ? `${list.length} flux` : (list[0].time ?? "").slice(0, 10)]
      .filter(Boolean)
      .join(" · ");
    if (label) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 - 8;
      const lw = Math.min(label.length * 6.6 + 12, 300);
      out.push(
        `<rect x="${mx - lw / 2}" y="${my - 12}" width="${lw}" height="18" rx="4" fill="#ffffff" stroke="#e5e7eb"/>`,
        `<text x="${mx}" y="${my + 1}" font-size="11" text-anchor="middle" fill="#111">${esc(clip(label, 46))}</text>`,
      );
    }
  }

  for (const n of nodes) {
    const p = pos.get(n.id)!;
    const l = labelOf(n.chain, n.address);
    out.push(
      `<g><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="10" fill="#ffffff" stroke="#d1d5db"/>`,
      `<text x="${p.x + 12}" y="${p.y + 20}" font-size="10" fill="#6b7280" letter-spacing="0.5">${esc(CHAIN_LABELS[n.chain].toUpperCase())}</text>`,
      `<text x="${p.x + 12}" y="${p.y + 38}" font-size="13" font-family="ui-monospace, Menlo, Consolas, monospace" fill="#111">${esc(shortAddr(n.address))}</text>`,
      l ? `<text x="${p.x + 12}" y="${p.y + 54}" font-size="11" fill="#374151">${esc(clip(l, 38))}</text>` : "",
      `</g>`,
    );
  }

  out.push(
    `<text x="${pad}" y="${height - 34}" font-size="11" fill="#6b7280">Trait plein : établi · tirets : probable · pointillés : hypothèse. Heures en UTC.</text>`,
    `<text x="${pad}" y="${height - 16}" font-size="11" fill="#6b7280">${esc(notice)}</text>`,
    `</svg>`,
  );
  return out.join("\n");
}
