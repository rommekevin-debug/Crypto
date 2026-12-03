import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/http/errors";

/** Réponse JSON d'erreur uniforme, avec un message en français. Jamais d'adresse dans les journaux serveur. */
export function errorResponse(e: unknown): Response {
  if (e instanceof AppError) {
    const headers: Record<string, string> = { "cache-control": "no-store" };
    if (e.code === "rate_limited" && "retryAfterSeconds" in e) headers["retry-after"] = String(e.retryAfterSeconds);
    return Response.json({ error: e.message, code: e.code }, { status: e.httpStatus, headers });
  }
  if (e instanceof z.ZodError) {
    return Response.json(
      { error: e.issues.map((i) => i.message).join(" ; "), code: "invalid_input" },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  // Message générique : le détail (qui pourrait contenir une adresse) n'est pas journalisé.
  console.error("Erreur interne", e instanceof Error ? e.name : typeof e);
  return Response.json(
    { error: "Erreur interne. Réessayez ; si le problème persiste, consultez le README (section Dépannage).", code: "internal" },
    { status: 500, headers: { "cache-control": "no-store" } },
  );
}

/** Refuse les requêtes venant d'un autre site (CSRF) ou non JSON. */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const bad = (message: string) => new z.ZodError([{ code: "custom", message, path: [], input: null }]);
  if (origin && host && new URL(origin).host !== host) throw bad("Requête refusée (origine différente).");
  if (req.headers.get("sec-fetch-site") === "cross-site") throw bad("Requête refusée (origine différente).");
}

export async function readJson(req: Request): Promise<unknown> {
  assertSameOrigin(req);
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new z.ZodError([{ code: "custom", message: "Requête JSON attendue.", path: [], input: null }]);
  }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > 10_000) throw new z.ZodError([{ code: "custom", message: "Requête trop volumineuse.", path: [], input: null }]);
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export function ok(data: unknown): Response {
  return Response.json(data, { headers: { "cache-control": "private, no-store" } });
}
