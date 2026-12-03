import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServer, isEmailAllowed } from "@/lib/supabase/server";

/**
 * Lien magique au format « token_hash » (recommandé : fonctionne même si l'e-mail
 * s'ouvre dans un autre navigateur que celui de la demande, fréquent sur téléphone).
 * Modèle d'e-mail Supabase : {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const fail = NextResponse.redirect(new URL("/connexion?erreur=lien", request.url));
  if (!tokenHash || !type || !/^[A-Za-z0-9_-]{10,200}$/.test(tokenHash)) return fail;
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error || !data.user) return fail;
  if (!isEmailAllowed(data.user.email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/connexion?erreur=interdit", request.url));
  }
  return NextResponse.redirect(new URL("/recherche", request.url));
}
