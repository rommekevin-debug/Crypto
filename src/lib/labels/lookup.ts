import "server-only";
import { type Chain, isEvm } from "@/lib/chains/types";
import raw from "@/data/labels.json";
import { type LabelCategory, type LabelSource, labelsFileSchema } from "./format";

/**
 * Étiquettes embarquées dans le site (src/data/labels.json, produit par scripts/import-labels.mts).
 * Aucune base de données : la recherche se fait en mémoire sur le serveur.
 */
export interface KnownLabel {
  chain: Chain;
  address: string;
  label: string;
  category: LabelCategory;
  source: string;
  sourceUrl: string;
  sourceRef: string | null;
  licence: string;
  certainty: LabelSource["certainty"];
  /** Date de récupération de la source par le script d'import. */
  importedAt: string;
  publishedAt: string | null;
  provenanceVerified: boolean;
  note: string;
}

let index: Map<string, KnownLabel[]> | null = null;
let sources: LabelSource[] = [];

function getIndex(): Map<string, KnownLabel[]> {
  if (index) return index;
  const file = labelsFileSchema.parse(raw);
  sources = file.sources;
  const byId = new Map(file.sources.map((s) => [s.id, s]));
  index = new Map();
  for (const [chain, address, label, category, sourceId, sourceRef] of file.entries) {
    const s = byId.get(sourceId);
    if (!s) continue;
    const k = `${chain}:${address}`;
    const l: KnownLabel = {
      chain,
      address,
      label,
      category,
      source: s.name,
      sourceUrl: s.url,
      sourceRef,
      licence: s.licence,
      certainty: s.certainty,
      importedAt: s.fetchedAt,
      publishedAt: s.publishedAt,
      provenanceVerified: s.provenanceVerified,
      note: s.note,
    };
    index.set(k, [...(index.get(k) ?? []), l]);
  }
  return index;
}

/** Étiquettes d'une adresse : les sanctions d'abord, puis les sources validées. */
export function findLabels(chain: Chain, address: string): KnownLabel[] {
  let list = getIndex().get(`${chain}:${address}`) ?? [];
  // Les listes publiques recensent surtout Ethereum : une même adresse 0x sur un réseau compatible
  // appartient en général au même titulaire (même clé), ce qui est signalé dans l'étiquette.
  if (isEvm(chain) && chain !== "ethereum") {
    const eth = (getIndex().get(`ethereum:${address}`) ?? []).map((l) => ({
      ...l,
      chain,
      label: `${l.label} (relevée sur Ethereum)`,
      certainty: l.category === "sanction" ? l.certainty : ("probable" as const),
    }));
    list = [...list, ...eth];
  }
  const rank = (l: KnownLabel) => (l.category === "sanction" ? 0 : 2) + (l.provenanceVerified ? 0 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

export function labelSources(): LabelSource[] {
  getIndex();
  return sources;
}
