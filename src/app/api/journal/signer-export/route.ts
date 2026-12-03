import { randomUUID } from "node:crypto";
import { signRecord } from "@/lib/audit/record";
import { getEnv } from "@/lib/env";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { signExportInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";

/** Horodate et signe l'empreinte SHA-256 d'un fichier exporté (inscrite ensuite au journal du dossier). */
export async function POST(req: Request) {
  try {
    await requireSession(req);
    const { sha256, label } = signExportInput.parse(await readJson(req));
    return ok(
      signRecord(getEnv().APP_SECRET, {
        v: 1,
        id: randomUUID(),
        action: "export",
        at: new Date().toISOString(),
        chain: null,
        address: null,
        source: label,
        requestUrl: null,
        httpStatus: null,
        sha256,
        fetchedAt: null,
        fromCache: false,
      }),
    );
  } catch (e) {
    return errorResponse(e);
  }
}
