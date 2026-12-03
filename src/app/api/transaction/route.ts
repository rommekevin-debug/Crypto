import { z } from "zod";
import { getTransaction } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const input = z.object({
  txid: z.string().trim().min(1, "Identifiant manquant").max(140),
  archiveRaw: z.boolean().default(true),
});

/** Transaction par identifiant (txid), dans le corps de la requête : jamais dans l'URL ni les journaux. */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { txid, archiveRaw } = input.parse(await readJson(req));
    return ok(await getTransaction(txid, archiveRaw));
  } catch (e) {
    return errorResponse(e);
  }
}
