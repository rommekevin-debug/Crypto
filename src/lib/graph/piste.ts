import type { Chain } from "@/lib/chains/types";
import type { Flow, Project } from "@/lib/local/model";

/**
 * « Fil rouge » de l'enquête : le chemin de l'argent jusqu'à l'adresse affichée, et au-delà.
 *
 * Source principale : les flux du graphe du dossier (enregistrés, donc retrouvés à la réouverture).
 * À défaut (adresse absente du graphe), le parcours de navigation de l'onglet : les fiches ouvertes
 * l'une après l'autre, comme l'historique d'un navigateur.
 */

export type StepState = "depart" | "ici" | "suivie" | "a-suivre" | "plateforme";

export interface PisteStep {
  /** Numéro affiché : « 1 », « 2 »… ; « 2b », « 2c »… pour les embranchements. */
  n: string;
  chain: Chain;
  address: string;
  state: StepState;
  /** Flux qui amène à cette étape (montant, date) ; null pour le départ ou le parcours de session. */
  via: Flow | null;
  /** Nom à afficher à la place de l'adresse (étiquette du dossier ou publique), s'il y en a un. */
  label: string | null;
}

export interface Piste {
  source: "graphe" | "session";
  /** Chemin principal, du départ à la dernière étape connue. */
  steps: PisteStep[];
  /** Autres branches qui partent d'une étape du chemin (fonds partis ailleurs). */
  branches: PisteStep[];
}

export interface StepLabel {
  label: string;
  category: string;
}

export interface TrailItem {
  chain: Chain;
  address: string;
}

const MAX_STEPS = 12;
/** Clé de comparaison : les adresses 0x ne tiennent pas compte de la casse. */
export const stepKey = (chain: Chain, address: string) =>
  `${chain}:${/^0x/i.test(address) ? address.toLowerCase() : address}`;

const byTime = (a: Flow, b: Flow) => (a.time ?? a.addedAt).localeCompare(b.time ?? b.addedAt);

export function buildPiste(
  project: Pick<Project, "flows" | "addresses"> | null,
  chain: Chain,
  address: string,
  labelOf: (chain: Chain, address: string) => StepLabel | null,
  trail: TrailItem[],
  /** Fil rouge réinitialisé : seuls les flux ajoutés depuis cette date comptent. */
  since: string | null = null,
): Piste | null {
  const here = stepKey(chain, address);
  const consulted = new Set((project?.addresses ?? []).map((a) => stepKey(a.chain, a.address)));
  const stateOf = (c: Chain, a: string, fallback: StepState): StepState => {
    if (stepKey(c, a) === here) return "ici";
    if (labelOf(c, a)?.category === "plateforme") return "plateforme";
    return fallback;
  };
  const step = (n: string, c: Chain, a: string, via: Flow | null, fallback: StepState): PisteStep => ({
    n,
    chain: c,
    address: a,
    via,
    state: stateOf(c, a, fallback),
    label: labelOf(c, a)?.label ?? null,
  });

  const flows = (project?.flows ?? []).filter((f) => f.from !== f.to && (!since || f.addedAt > since));
  const incoming = new Map<string, Flow[]>();
  const outgoing = new Map<string, Flow[]>();
  for (const f of [...flows].sort(byTime)) {
    const to = stepKey(f.chain, f.to);
    const from = stepKey(f.chain, f.from);
    incoming.set(to, [...(incoming.get(to) ?? []), f]);
    outgoing.set(from, [...(outgoing.get(from) ?? []), f]);
  }

  if (incoming.has(here) || outgoing.has(here)) {
    // En amont : on remonte par le premier flux arrivé à chaque adresse jusqu'au départ.
    const back: { chain: Chain; address: string; via: Flow | null }[] = [
      { chain, address, via: incoming.get(here)?.[0] ?? null },
    ];
    const seen = new Set([here]);
    for (;;) {
      const first = back[0];
      const f = first.via;
      if (!f || back.length >= MAX_STEPS) break;
      const k = stepKey(f.chain, f.from);
      if (seen.has(k)) {
        first.via = null;
        break;
      }
      seen.add(k);
      back.unshift({ chain: f.chain, address: f.from, via: incoming.get(k)?.[0] ?? null });
    }
    back[0].via = null;
    // En aval : on suit en priorité la destination déjà consultée (sinon la première), les autres sont des branches.
    const forward: { chain: Chain; address: string; via: Flow }[] = [];
    const side: { from: number; f: Flow }[] = [];
    let cur = here;
    while (back.length + forward.length < MAX_STEPS) {
      const outs = (outgoing.get(cur) ?? []).filter((f) => !seen.has(stepKey(f.chain, f.to)));
      const uniq = [...new Map(outs.map((f) => [stepKey(f.chain, f.to), f])).values()];
      if (!uniq.length) break;
      const main = uniq.find((f) => consulted.has(stepKey(f.chain, f.to))) ?? uniq[0];
      for (const f of uniq) if (f !== main) side.push({ from: back.length + forward.length, f });
      forward.push({ chain: main.chain, address: main.to, via: main });
      cur = stepKey(main.chain, main.to);
      seen.add(cur);
      if (labelOf(main.chain, main.to)?.category === "plateforme") break; // le suivi s'arrête à la plateforme
    }
    const path = [...back, ...forward];
    const steps = path.map((p, i) =>
      step(
        String(i + 1),
        p.chain,
        p.address,
        p.via,
        i === 0 ? "depart" : consulted.has(stepKey(p.chain, p.address)) ? "suivie" : "a-suivre",
      ),
    );
    const letters = new Map<number, number>();
    const branches = side.map(({ from, f }) => {
      const count = (letters.get(from) ?? 0) + 1;
      letters.set(from, count);
      const n = `${from + 1}${String.fromCharCode(97 + count)}`; // départ de l'étape 2 → « 3b », « 3c »…
      return step(n, f.chain, f.to, f, consulted.has(stepKey(f.chain, f.to)) ? "suivie" : "a-suivre");
    });
    return { source: "graphe", steps, branches };
  }

  // Parcours de la session : les fiches ouvertes dans cet onglet, jusqu'à celle-ci.
  const i = trail.findIndex((t) => stepKey(t.chain, t.address) === here);
  const path = (i >= 0 ? trail.slice(0, i + 1) : [...trail, { chain, address }]).slice(-MAX_STEPS);
  if (path.length < 2) return null;
  return {
    source: "session",
    steps: path.map((t, j) => step(String(j + 1), t.chain, t.address, null, j === 0 ? "depart" : "suivie")),
    branches: [],
  };
}

/** Numéro d'étape d'une adresse dans la piste (pour les repères de la liste des transactions). */
export function stepOf(piste: Piste | null, chain: Chain, address: string): PisteStep | null {
  if (!piste) return null;
  const k = stepKey(chain, address);
  return [...piste.steps, ...piste.branches].find((s) => stepKey(s.chain, s.address) === k) ?? null;
}
