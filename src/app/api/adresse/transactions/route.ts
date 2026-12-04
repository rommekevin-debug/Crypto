import { getTransfers } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { transfersInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    await requireSession(req);
    const input = transfersInput.parse(await readJson(req));
    return ok(await getTransfers(input));
  } catch (e) {
    return errorResponse(e);
  }
}
