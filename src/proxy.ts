import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Rafraîchit la session Supabase et redirige vers /connexion si l'utilisateur n'est pas connecté.
 * Vérification « optimiste » : chaque route API revérifie l'utilisateur (requireUser) et la base applique la RLS.
 */
const PUBLIC_PATHS = ["/connexion", "/auth/", "/indisponible"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p));
  const isApi = path.startsWith("/api/");

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return isPublic
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/indisponible?raison=configuration", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
      },
    },
  });

  let user = null;
  let dbDown = false;
  try {
    const { data, error } = await supabase.auth.getUser();
    user = data.user;
    if (error && (error.status === undefined || error.status === 0 || error.status >= 500)) dbDown = true;
  } catch {
    dbDown = true;
  }

  if (dbDown && !isPublic) {
    if (isApi) {
      return NextResponse.json(
        {
          error:
            "La base de données ne répond pas. Un projet Supabase gratuit est mis en pause après 7 jours d'inactivité : ouvrez supabase.com, sélectionnez le projet puis « Restore project ».",
          code: "db_unavailable",
        },
        { status: 503 },
      );
    }
    return NextResponse.redirect(new URL("/indisponible?raison=base", request.url));
  }

  if (!user && !isPublic) {
    if (isApi) return NextResponse.json({ error: "Session expirée. Reconnectez-vous.", code: "unauthenticated" }, { status: 401 });
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest).*)"],
};
