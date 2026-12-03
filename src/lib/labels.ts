import "server-only";
import { z } from "zod";
import type { Chain } from "@/lib/chains/types";
import raw from "@/data/labels.json";

/**
 * Étiquettes embarquées dans le site (fichier généré par les scripts d'import, phase 2).
 * Aucune base de données : la recherche se fait en mémoire sur le serveur.
 */
const labelSchema = z.object({
  chain: z.enum(["bitcoin", "ethereum", "tron"]),
  address: z.string(),
  label: z.string(),
  category: z.enum(["plateforme", "sanction", "arnaque", "autre"]),
  source: z.string(),
  sourceRef: z.string().nullable(),
  certainty: z.enum(["etabli", "probable", "hypothese"]),
  importedAt: z.string(),
  provenanceVerified: z.boolean(),
});
export type KnownLabel = z.infer<typeof labelSchema>;

let index: Map<string, KnownLabel[]> | null = null;

function getIndex(): Map<string, KnownLabel[]> {
  if (index) return index;
  index = new Map();
  for (const l of z.array(labelSchema).parse(raw)) {
    const k = `${l.chain}:${l.address}`;
    index.set(k, [...(index.get(k) ?? []), l]);
  }
  return index;
}

export function findLabels(chain: Chain, address: string): KnownLabel[] {
  return getIndex().get(`${chain}:${address}`) ?? [];
}
