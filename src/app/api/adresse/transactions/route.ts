import { getTransfers, type TransfersEvent } from "@/lib/service/lookup";
import { errorResponse, ok, readJson, requireSession } from "@/lib/service/respond";
import { transfersStreamInput } from "@/lib/service/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Transactions d'une adresse. Avec `stream: true`, la réponse est envoyée ligne par ligne (NDJSON) :
 * progression de la lecture, transactions de chaque page, puis résultat complet (ou erreur, en français).
 */
export async function POST(req: Request) {
  let input;
  try {
    await requireSession(req);
    input = transfersStreamInput.parse(await readJson(req));
  } catch (e) {
    return errorResponse(e);
  }
  const { stream, ...rest } = input;
  if (!stream) {
    try {
      return ok(await getTransfers(rest));
    } catch (e) {
      return errorResponse(e);
    }
  }

  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
      try {
        const result = await getTransfers(rest, (e: TransfersEvent) => send(e));
        send({ type: "result", data: result });
      } catch (e) {
        // Même message (en français) et même code que la réponse JSON d'erreur.
        const r = errorResponse(e);
        const j = (await r.json()) as { error: string; code: string };
        send({ type: "error", status: r.status, error: j.error, code: j.code });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "private, no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
