"use client";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; code: string };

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
    return { ok: false, error: "Pas de connexion réseau. Vérifiez la couverture du téléphone puis réessayez.", code: "network" };
  }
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
