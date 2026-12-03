import { z } from "zod";
import { CHAINS } from "@/lib/chains/types";
import { findLabels } from "@/lib/labels/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";

export const dynamic = "force-dynamic";

const input = z.object({
  items: z.array(z.object({ chain: z.enum(CHAINS), address: z.string().min(1).max(120) })).max(1000),
});

/**
 * Étiquettes publiques d'une liste d'adresses (pour le graphe). Recherche locale dans le fichier
 * embarqué : aucune source externe n'est interrogée, donc pas de consultation à journaliser.
 */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { items } = input.parse(await readJson(req, 200_000));
    const out: Record<string, ReturnType<typeof findLabels>> = {};
    for (const { chain, address } of items) {
      const l = findLabels(chain, address);
      if (l.length) out[`${chain}:${address}`] = l;
    }
    return ok(out);
  } catch (e) {
    return errorResponse(e);
  }
}
