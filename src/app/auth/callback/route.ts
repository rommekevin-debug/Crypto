import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServer, isEmailAllowed } from "@/lib/supabase/server";

/** Lien magique au format « code » (PKCE) : ne fonctionne que dans le navigateur qui a fait la demande. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/connexion?erreur=lien", request.url));
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/connexion?erreur=navigateur", request.url));
  if (!isEmailAllowed(data.user.email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/connexion?erreur=interdit", request.url));
  }
  return NextResponse.redirect(new URL("/recherche", request.url));
}
