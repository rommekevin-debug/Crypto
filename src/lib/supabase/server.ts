import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";
import { AuthError, DbUnavailableError } from "@/lib/http/errors";

/** Client Supabase lié à la session de l'utilisateur : toutes les requêtes passent par la RLS. */
export async function createSupabaseServer(): Promise<SupabaseClient> {
  const env = getEnv();
  const cookieStore = await cookies();
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Appel depuis un Server Component : les cookies seront rafraîchis par proxy.ts.
        }
      },
    },
  });
}

/** Erreur Supabase → erreur applicative. Une erreur sans code Postgres = base injoignable (souvent : projet en pause). */
export function assertDb(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code && /^[0-9A-Z]{5}$/.test(error.code)) {
    throw new Error(`Erreur de base de données (${error.code}).`);
  }
  throw new DbUnavailableError(error.message);
}

export function isEmailAllowed(email: string | null | undefined): boolean {
  const allowed = getEnv().ALLOWED_EMAILS;
  if (allowed.length === 0) return true; // non recommandé : voir README
  return !!email && allowed.includes(email.toLowerCase());
}

/** Utilisateur authentifié et autorisé, sinon erreur. */
export async function requireUser(supabase: SupabaseClient): Promise<User> {
  let data: Awaited<ReturnType<SupabaseClient["auth"]["getUser"]>>["data"];
  let error: Awaited<ReturnType<SupabaseClient["auth"]["getUser"]>>["error"];
  try {
    ({ data, error } = await supabase.auth.getUser());
  } catch (e) {
    throw new DbUnavailableError(e instanceof Error ? e.message : undefined);
  }
  if (error && (error.status === undefined || error.status >= 500 || error.status === 0)) {
    throw new DbUnavailableError(error.message);
  }
  if (!data.user) throw new AuthError();
  if (!isEmailAllowed(data.user.email)) throw new AuthError("Ce compte n'est pas autorisé à utiliser l'outil.");
  return data.user;
}
