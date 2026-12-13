import { type Chain, isEvm, isUtxo, NATIVE_ASSET } from "@/lib/chains/types";
import { transferToFlows } from "@/lib/graph/flows";
import type { FlowInput } from "@/lib/local/store";
import { officialStable } from "@/lib/prices/pairs";
import type { Transfer } from "@/lib/providers/types";

/**
 * Suivi automatique, partie « calcul » (sans réseau) : à partir de fonds arrivés sur une adresse,
 * choisit les sorties qui les emportent probablement. Heuristique simple et explicable :
 *  - même actif, sorties confirmées postérieures (ou simultanées) à l'arrivée ;
 *  - Bitcoin / Litecoin : la première transaction sortante après l'arrivée (elle dépense en général ces fonds) ;
 *  - autres réseaux : sorties dans l'ordre chronologique jusqu'à couvrir le montant arrivé (« premier entré, premier sorti »).
 * Tous les flux produits sont des HYPOTHÈSES : la blockchain dit que la transaction existe, pas que ce sont les fonds de la victime.
 */

export interface Arrival {
  chain: Chain;
  address: string;
  time: string;
  raw: string;
  decimals: number;
  asset: string;
  contract: string | null;
}

/** Identifiant d'actif attendu par l'API pour lister les transferts de cet actif. */
export function assetIdFor(chain: Chain, asset: string, contract: string | null): string {
  if (!contract && asset === NATIVE_ASSET[chain].symbol) return "native";
  const s = contract ? officialStable(chain, contract) : null;
  if (s) return s;
  if (isEvm(chain)) return "ERC20";
  if (chain === "tron") return "TRC20";
  if (chain === "solana") return "SPL";
  return "native";
}

const sameAsset = (t: Transfer, a: Arrival) =>
  a.contract ? t.contract?.toLowerCase() === a.contract.toLowerCase() : t.contract === null && t.asset === a.asset;

export const TRACE_DETAIL =
  "Suivi automatique : sortie choisie d'après la chronologie et le montant, après l'arrivée des fonds. Hypothèse à vérifier.";

/** Sorties retenues depuis `a.address`, au plus `maxBranches`. */
export function pickOutgoing(transfers: Transfer[], a: Arrival, maxBranches = 3): Transfer[] {
  const after = Date.parse(a.time);
  const outs = transfers
    .filter(
      (t) =>
        t.direction === "out" && t.status === "confirmed" && t.time && Date.parse(t.time) >= after && sameAsset(t, a),
    )
    .sort((x, y) => Date.parse(x.time!) - Date.parse(y.time!));
  if (outs.length === 0) return [];
  if (isUtxo(a.chain)) return [outs[0]];
  const target = BigInt(a.raw);
  const picked: Transfer[] = [];
  let sum = BigInt(0);
  for (const t of outs) {
    picked.push(t);
    sum += BigInt(t.raw);
    // 2 % de tolérance : frais prélevés ou petite somme laissée sur l'adresse.
    if (sum * BigInt(100) >= target * BigInt(98) || picked.length >= maxBranches) break;
  }
  return picked;
}

/** Flux d'hypothèse correspondant aux sorties retenues, et arrivées suivantes à explorer. */
export function stepFlows(outs: Transfer[], from: string, maxBranches = 3): { flows: FlowInput[]; next: Arrival[] } {
  const flows: FlowInput[] = [];
  for (const t of outs) {
    let fs = transferToFlows(t, from);
    // Bitcoin : on garde les plus grosses sorties (la monnaie rendue repart souvent vers une nouvelle adresse de l'expéditeur).
    if (fs.length > maxBranches)
      fs = [...fs].sort((x, y) => (BigInt(y.raw ?? "0") > BigInt(x.raw ?? "0") ? 1 : -1)).slice(0, maxBranches);
    flows.push(
      ...fs.map((f) => ({
        ...f,
        certainty: "hypothese" as const,
        detail: f.detail ? `${TRACE_DETAIL} ${f.detail}` : TRACE_DETAIL,
      })),
    );
  }
  const next = flows
    .filter((f) => f.raw && f.time && f.decimals !== null && f.asset)
    .map((f) => ({
      chain: f.chain,
      address: f.to,
      time: f.time!,
      raw: f.raw!,
      decimals: f.decimals!,
      asset: f.asset!,
      contract: f.contract ?? null,
    }));
  return { flows, next };
}

/** Catégories d'étiquette où le suivi s'arrête (identité obtenable, ou piste cassée). */
export const STOP_CATEGORIES: Record<string, string> = {
  plateforme: "plateforme d'échange : réquisition possible",
  sanction: "adresse sanctionnée",
  melangeur: "mélangeur : piste cassée",
  pont: "pont vers une autre blockchain",
  echange: "échange décentralisé : l'actif change",
};
