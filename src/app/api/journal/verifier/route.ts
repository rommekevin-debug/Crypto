import { auditRecordSchema, verifyRecord } from "@/lib/audit/record";
import { getEnv } from "@/lib/env";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { verifyInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";

/** Vérifie la signature de chaque enregistrement du journal d'un dossier. */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { records } = verifyInput.parse(await readJson(req, 20_000_000));
    const secret = getEnv().APP_SECRET;
    const invalid: number[] = [];
    records.forEach((r, i) => {
      const p = auditRecordSchema.safeParse(r);
      if (!p.success || !verifyRecord(secret, p.data)) invalid.push(i);
    });
    return ok({ total: records.length, valid: records.length - invalid.length, invalid });
  } catch (e) {
    return errorResponse(e);
  }
}
