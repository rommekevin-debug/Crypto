import { getAddressSheet } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { addressInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST (et non GET) : l'adresse consultée ne figure jamais dans une URL, donc jamais dans les journaux d'accès. */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { address, archiveRaw } = addressInput.parse(await readJson(req));
    return ok(await getAddressSheet(address, archiveRaw));
  } catch (e) {
    return errorResponse(e);
  }
}
