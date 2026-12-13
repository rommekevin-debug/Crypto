import type { Chain } from "@/lib/chains/types";
import { nodeId } from "@/lib/graph/flows";
import type { Project } from "@/lib/local/model";
import { eurCents, type PriceTable } from "@/lib/prices/pairs";

/**
 * Préjudice suivi : où est allé l'argent sorti des adresses de la victime ?
 *
 * Méthode (indicative, présentée comme telle) :
 * - on part des flux du graphe sortant d'une adresse étiquetée « victime » : c'est le préjudice suivi ;
 * - on parcourt les flux dans l'ordre chronologique, valorisés en euros au cours du jour de chaque transaction ;
 * - à chaque adresse intermédiaire, une sortie emporte une part des fonds de la victime proportionnelle à
 *   leur poids dans le solde de l'adresse (méthode dite « proportionnelle ») ; les fonds d'origine inconnue
 *   sont supposés ne pas venir de la victime ;
 * - le suivi s'arrête sur une plateforme (fonds retrouvés, à réquisitionner), un mélangeur ou un pont
 *   (point de rupture) ; ce qui reste ailleurs est « sans suite connue ».
 * Les flux « hypothèse » et les montants sans cours ne sont pas comptés (ils sont dénombrés à part).
 */

export type Role = "victime" | "plateforme" | "rupture" | null;

export interface NodeInfo {
  role: Role;
  /** Nom affiché : plateforme, mélangeur ou pont (étiquette du dossier en priorité, sinon étiquette publique). */
  name: string | null;
}

export interface Bucket {
  name: string;
  cents: bigint;
  addresses: { chain: Chain; address: string; cents: bigint }[];
}

export interface Prejudice {
  victims: { chain: Chain; address: string }[];
  /** Total sorti des adresses de la victime (valorisé). */
  total: bigint;
  platforms: Bucket[];
  ruptures: Bucket[];
  /** Fonds restés sur une adresse sans suite connue (bout de piste, portefeuille du suspect…). */
  unknown: { chain: Chain; address: string; cents: bigint }[];
  unknownTotal: bigint;
  /** Fonds revenus sur une adresse de la victime (remboursement, « gains » versés pour la mettre en confiance). */
  returned: bigint;
  /** Sorties de la victime sans cours en euros (jeton non valorisé) : non comptées. */
  unvaluedVictimFlows: number;
  /** Autres flux sans cours ou classés « hypothèse » : non comptés. */
  skippedFlows: number;
  /** Un cours hebdomadaire a été utilisé (cours journalier absent). */
  weekly: boolean;
}

type PublicLabels = Record<string, { label: string; category: string }[]>;

/** Rôle d'une adresse : étiquettes du dossier d'abord, puis étiquettes publiques. */
export function nodeRoles(p: Project, publicLabels: PublicLabels = {}): Map<string, NodeInfo> {
  const out = new Map<string, NodeInfo>();
  const classify = (category: string): Role =>
    category === "victime"
      ? "victime"
      : category === "plateforme"
        ? "plateforme"
        : category === "melangeur" || category === "pont"
          ? "rupture"
          : null;
  for (const [k, ls] of Object.entries(publicLabels)) {
    const l = ls.find((x) => classify(x.category));
    if (l) out.set(k, { role: classify(l.category), name: l.label });
  }
  for (const a of p.addresses) {
    const l = a.labels.find((x) => classify(x.category));
    if (l)
      out.set(nodeId(a.chain, a.address), {
        role: classify(l.category),
        name: l.category === "victime" ? null : l.label,
      });
  }
  return out;
}

export function computePrejudice(
  p: Project,
  prices: PriceTable | undefined,
  publicLabels: PublicLabels = {},
): Prejudice {
  const roles = nodeRoles(p, publicLabels);
  const role = (k: string) => roles.get(k)?.role ?? null;
  const victims = p.addresses
    .filter((a) => role(nodeId(a.chain, a.address)) === "victime")
    .map((a) => ({ chain: a.chain, address: a.address }));

  // Montants valorisés. Bitcoin entrant à plusieurs payeurs : le total reçu est réparti entre eux à parts égales.
  const payers = new Map<string, number>();
  for (const f of p.flows)
    if (f.detail && f.txid) payers.set(`${f.txid}|${f.to}`, (payers.get(`${f.txid}|${f.to}`) ?? 0) + 1);
  let weekly = false;
  let skipped = 0;
  let unvaluedVictim = 0;
  const moves: { from: string; to: string; cents: bigint; time: string; chain: Chain; toAddress: string }[] = [];
  for (const f of p.flows) {
    if (f.kind !== "transaction" || f.from === f.to) continue;
    const fromVictim = role(nodeId(f.chain, f.from)) === "victime";
    const v = f.certainty === "hypothese" ? null : eurCents(prices, f);
    if (!v || !f.time) {
      if (fromVictim) unvaluedVictim++;
      else skipped++;
      continue;
    }
    weekly ||= v.weekly;
    const n = f.detail && f.txid ? (payers.get(`${f.txid}|${f.to}`) ?? 1) : 1;
    moves.push({
      from: nodeId(f.chain, f.from),
      to: nodeId(f.chain, f.to),
      cents: v.cents / BigInt(n),
      time: f.time,
      chain: f.chain,
      toAddress: f.to,
    });
  }
  moves.sort((a, b) => a.time.localeCompare(b.time));

  const bal = new Map<string, bigint>();
  const taint = new Map<string, bigint>();
  const absorbed = new Map<string, { chain: Chain; address: string; cents: bigint }>();
  let total = BigInt(0);
  let returned = BigInt(0);
  const get = (m: Map<string, bigint>, k: string) => m.get(k) ?? BigInt(0);

  for (const m of moves) {
    const rFrom = role(m.from);
    const rTo = role(m.to);
    if (rTo === "victime" && rFrom === "victime") continue;
    // Part des fonds de la victime emportée par cette sortie.
    let t: bigint;
    if (rFrom === "victime") {
      t = m.cents;
      total += m.cents;
    } else if (rFrom === "plateforme" || rFrom === "rupture") {
      t = BigInt(0); // le suivi s'arrête à ces adresses (fonds mélangés)
    } else {
      const b = get(bal, m.from);
      const tf = get(taint, m.from);
      const denom = b > m.cents ? b : m.cents;
      t = denom > BigInt(0) ? (m.cents * tf) / denom : BigInt(0);
      if (t > tf) t = tf;
      bal.set(m.from, b > m.cents ? b - m.cents : BigInt(0));
      taint.set(m.from, tf - t);
    }
    if (rTo === "victime") {
      returned += t;
      continue;
    }
    if (rTo === "plateforme" || rTo === "rupture") {
      const cur = absorbed.get(m.to) ?? { chain: m.chain, address: m.toAddress, cents: BigInt(0) };
      cur.cents += t;
      absorbed.set(m.to, cur);
      continue;
    }
    bal.set(m.to, get(bal, m.to) + m.cents);
    taint.set(m.to, get(taint, m.to) + t);
  }

  const bucket = (wanted: Role): Bucket[] => {
    const by = new Map<string, Bucket>();
    for (const [k, a] of absorbed) {
      if (role(k) !== wanted || a.cents === BigInt(0)) continue;
      const name = roles.get(k)?.name ?? "Sans nom";
      const b = by.get(name) ?? { name, cents: BigInt(0), addresses: [] };
      b.cents += a.cents;
      b.addresses.push(a);
      by.set(name, b);
    }
    return [...by.values()].sort((x, y) => (y.cents > x.cents ? 1 : y.cents < x.cents ? -1 : 0));
  };
  const addr = new Map(p.flows.map((f) => [nodeId(f.chain, f.to), { chain: f.chain, address: f.to }]));
  const unknown = [...taint]
    .filter(([, c]) => c > BigInt(0))
    .map(([k, cents]) => ({ ...addr.get(k)!, cents }))
    .sort((x, y) => (y.cents > x.cents ? 1 : y.cents < x.cents ? -1 : 0));

  return {
    victims,
    total,
    platforms: bucket("plateforme"),
    ruptures: bucket("rupture"),
    unknown,
    unknownTotal: unknown.reduce((s, u) => s + u.cents, BigInt(0)),
    returned,
    unvaluedVictimFlows: unvaluedVictim,
    skippedFlows: skipped,
    weekly,
  };
}
