import { type Chain, isUtxo } from "@/lib/chains/types";
import type { Flow } from "@/lib/local/model";
import type { FlowInput } from "@/lib/local/store";
import type { Transfer } from "@/lib/providers/types";

/**
 * Transforme une transaction de la liste en flux du graphe, vus depuis l'adresse consultée.
 * - Ethereum / Tron : un flux de l'expéditeur vers le destinataire, montant exact.
 * - Bitcoin sortant : un flux par sortie vers une autre adresse, avec le montant exact de cette sortie.
 * - Bitcoin entrant : un flux depuis chaque adresse en entrée ; le montant est le total reçu
 *   (on ne peut pas savoir quelle entrée a « payé » quelle sortie), ce qui est précisé.
 */
export function transferToFlows(t: Transfer, self: string): FlowInput[] {
  const base = {
    kind: "transaction" as const,
    chain: t.chain,
    txid: t.txid,
    asset: t.asset,
    contract: t.contract,
    decimals: t.decimals,
    time: t.time,
    explorerUrl: t.explorerUrl,
    certainty: "etabli" as const,
  };
  if (t.status === "failed") return [];

  if (isUtxo(t.chain) && t.btc) {
    if (t.direction === "out") {
      return t.btc.outputs
        .filter((o) => o.address && o.address !== self)
        .map((o) => ({ ...base, from: self, to: o.address as string, raw: o.value, detail: "" }));
    }
    const senders = [...new Set(t.btc.inputs.map((i) => i.address).filter((a): a is string => !!a && a !== self))];
    const detail =
      senders.length > 1
        ? `Montant total reçu par l'adresse ; ${senders.length} adresses ont payé ensemble cette transaction.`
        : "";
    return senders.map((from) => ({ ...base, from, to: self, raw: t.raw, detail }));
  }

  const other = t.counterparties[0];
  if (!other || t.direction === "self") return [];
  return [
    t.direction === "out"
      ? { ...base, from: self, to: other, raw: t.raw, detail: "" }
      : { ...base, from: other, to: self, raw: t.raw, detail: "" },
  ];
}

export const nodeId = (chain: Chain, address: string) => `${chain}:${address}`;

export interface LayoutNode {
  id: string;
  chain: Chain;
  address: string;
  x: number;
  y: number;
}

/**
 * Disposition automatique en colonnes, de gauche à droite dans le sens des fonds :
 * une adresse est placée une colonne après la plus lointaine de celles qui l'ont alimentée.
 * Les positions déplacées à la main par l'enquêteur sont conservées.
 */
export function layout(
  flows: Flow[],
  positions: Record<string, { x: number; y: number }> = {},
  colWidth = 280,
  rowHeight = 130,
): LayoutNode[] {
  const sorted = [...flows].sort((a, b) => (a.time ?? "9999").localeCompare(b.time ?? "9999"));
  const order: string[] = [];
  const meta = new Map<string, { chain: Chain; address: string }>();
  const incoming = new Map<string, Set<string>>();
  const pairs: [string, string][] = [];
  for (const f of sorted) {
    const a = nodeId(f.chain, f.from);
    const b = nodeId(f.chain, f.to);
    for (const [id, address] of [
      [a, f.from],
      [b, f.to],
    ] as const) {
      if (!meta.has(id)) {
        meta.set(id, { chain: f.chain, address });
        order.push(id);
      }
    }
    pairs.push([a, b]);
  }
  // Un flux ne fait avancer d'une colonne que s'il va d'une adresse apparue plus tôt vers une plus récente :
  // les retours en arrière (cycles) ne déforment pas la disposition.
  const rank = new Map(order.map((id, i) => [id, i]));
  for (const [a, b] of pairs) {
    if (a !== b && rank.get(a)! < rank.get(b)!) incoming.set(b, (incoming.get(b) ?? new Set()).add(a));
  }

  // Profondeur = plus long chemin depuis une source (les liens vont toujours vers une adresse plus récente).
  const depth = new Map<string, number>();
  for (const id of order) {
    let d = 0;
    for (const p of incoming.get(id) ?? []) d = Math.max(d, (depth.get(p) ?? 0) + 1);
    depth.set(id, d);
  }

  const rows = new Map<number, number>();
  return order.map((id) => {
    const d = depth.get(id) ?? 0;
    const r = rows.get(d) ?? 0;
    rows.set(d, r + 1);
    const m = meta.get(id)!;
    const saved = positions[id];
    return { id, chain: m.chain, address: m.address, x: saved?.x ?? d * colWidth, y: saved?.y ?? r * rowHeight };
  });
}

/**
 * Adresses « sosies » : même début (4 caractères) et même fin (4 caractères) qu'une autre adresse
 * différente de la liste. Signe classique d'empoisonnement d'adresse (adresse piège).
 * Renvoie, pour chaque adresse suspecte, l'adresse à laquelle elle ressemble.
 */
export function lookalikes(addresses: Iterable<string>, reference: Iterable<string> = []): Map<string, string> {
  const sig = (a: string) => {
    const s = a.startsWith("0x") ? a.slice(2) : a;
    return `${s.slice(0, 4).toLowerCase()}…${s.slice(-4).toLowerCase()}`;
  };
  const all = [...new Set([...reference, ...addresses])];
  const bySig = new Map<string, string[]>();
  for (const a of all) {
    if (a.length < 20) continue;
    const k = sig(a);
    bySig.set(k, [...(bySig.get(k) ?? []), a]);
  }
  const ref = new Set(reference);
  const out = new Map<string, string>();
  for (const group of bySig.values()) {
    if (group.length < 2) continue;
    for (const a of group) {
      if (ref.has(a)) continue; // l'adresse consultée elle-même n'est jamais la « piège »
      const twin = group.find((b) => b !== a && ref.has(b)) ?? group.find((b) => b !== a);
      if (twin) out.set(a, twin);
    }
  }
  return out;
}

/**
 * « Bouts de piste » : flux dont l'adresse d'arrivée n'a encore aucune sortie dans le graphe.
 * Ce sont les points de départ naturels du suivi automatique (une entrée par adresse, la plus récente).
 */
export function looseEnds(flows: Flow[]): Flow[] {
  const hasOut = new Set(flows.map((f) => nodeId(f.chain, f.from)));
  const best = new Map<string, Flow>();
  for (const f of flows) {
    if (f.kind !== "transaction" || !f.raw || !f.time || f.decimals === null || !f.asset) continue;
    const k = nodeId(f.chain, f.to);
    if (hasOut.has(k)) continue;
    const cur = best.get(k);
    if (!cur || (cur.time ?? "") < f.time) best.set(k, f);
  }
  return [...best.values()].sort((a, b) => (b.time ?? "").localeCompare(a.time ?? ""));
}
