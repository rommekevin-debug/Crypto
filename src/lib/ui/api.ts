"use client";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; code: string };

/** Pas de réseau : signale-le au bandeau « Hors ligne » et renvoie un message en français. */
function offline(): { ok: false; error: string; code: string } {
  window.dispatchEvent(new Event("kryptoflux:hors-ligne"));
  return {
    ok: false,
    error: "Pas de connexion réseau. Vérifiez la couverture du téléphone puis réessayez.",
    code: "network",
  };
}

/**
 * Appel « en flux » (réponse NDJSON, une ligne JSON par événement) : `onEvent` reçoit chaque événement
 * intermédiaire ; la ligne `result` (ou `error`) donne le résultat final. Si le serveur répond en JSON
 * classique (erreur avant le début du flux), le résultat est lu comme avec `postJson`.
 */
export async function postStream<T>(
  url: string,
  body: unknown,
  onEvent: (e: { type: string } & Record<string, unknown>) => void,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/x-ndjson" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return offline();
  }
  if (!(res.headers.get("content-type") ?? "").includes("ndjson") || !res.body) return readJsonResult<T>(res);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let final: ApiResult<T> | null = null;
  const handle = (line: string) => {
    if (!line.trim()) return;
    let e: { type: string } & Record<string, unknown>;
    try {
      e = JSON.parse(line);
    } catch {
      return;
    }
    if (e.type === "result") final = { ok: true, data: e.data as T };
    else if (e.type === "error") {
      if (e.status === 401) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/connexion";
      }
      final = {
        ok: false,
        error: String(e.error ?? "Erreur du serveur. Réessayez dans un instant."),
        code: String(e.code ?? "http"),
      };
    } else onEvent(e);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf("\n")) >= 0) {
        handle(buf.slice(0, i));
        buf = buf.slice(i + 1);
      }
    }
    handle(buf + dec.decode());
  } catch {
    return { ok: false, error: "Connexion interrompue pendant la lecture. Réessayez.", code: "network" };
  }
  return (
    final ?? {
      ok: false,
      error: "Réponse incomplète du serveur (délai dépassé ?). Réessayez dans un instant.",
      code: "http",
    }
  );
}

/** Appel à nos propres routes API (le navigateur ne contacte jamais directement une blockchain). */
export async function postJson<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return offline();
  }
  return readJsonResult<T>(res);
}

async function readJsonResult<T>(res: Response): Promise<ApiResult<T>> {
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* corps vide ou non JSON */
  }
  if (res.ok) return { ok: true, data: json as T };
  const j = (json ?? {}) as { error?: string; code?: string };
  if (res.status === 401) {
    // Rechargement complet volontaire : le proxy gère la redirection et le rafraîchissement de session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/connexion";
  }
  const fallback =
    res.status === 504
      ? "Délai dépassé : la source a mis trop de temps à répondre. Réessayez dans un instant."
      : `Erreur du serveur (code ${res.status}). Réessayez dans un instant.`;
  return { ok: false, error: j.error ?? fallback, code: j.code ?? "http" };
}
