import { z } from "zod";
import { type Chain, CHAINS } from "@/lib/chains/types";
import type { KnownLabel } from "@/lib/labels/lookup";
import { labelsFor } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";

export const dynamic = "force-dynamic";

const input = z.object({
  items: z.array(z.object({ chain: z.enum(CHAINS), address: z.string().min(1).max(120) })).max(1000),
});

/**
 * Étiquettes publiques d'une liste d'adresses (pour le graphe) : fichier embarqué et listes officielles
 * des plateformes. Aucune blockchain n'est interrogée, donc pas de consultation à journaliser.
 */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { items } = input.parse(await readJson(req, 200_000));
    const byChain = new Map<Chain, string[]>();
    for (const { chain, address } of items) byChain.set(chain, [...(byChain.get(chain) ?? []), address]);
    const out: Record<string, KnownLabel[]> = {};
    for (const [chain, addresses] of byChain) {
      const { labels } = await labelsFor(chain, addresses);
      for (const [a, l] of Object.entries(labels)) out[`${chain}:${a}`] = l;
    }
    return ok(out);
  } catch (e) {
    return errorResponse(e);
  }
}
