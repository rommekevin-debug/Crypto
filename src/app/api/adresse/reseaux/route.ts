import { scanEvmNetworks } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { addressInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Sur quels réseaux compatibles Ethereum une adresse 0x a-t-elle servi ? POST : l'adresse ne figure jamais dans une URL. */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { address, archiveRaw } = addressInput.parse(await readJson(req));
    return ok(await scanEvmNetworks(address, archiveRaw));
  } catch (e) {
    return errorResponse(e);
  }
}
