import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

/**
 * Barrière d'accès (si APP_PASSWORD est défini) : sans session valide (cookie signé), redirection vers /connexion.
 * Chaque route API revérifie la session (requireSession).
 */
const PUBLIC_PATHS = ["/connexion"];

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PUBLIC_PATHS.includes(path)) return NextResponse.next();
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) {
    return new NextResponse(
      "Configuration incomplète : définissez APP_SECRET (au moins 32 caractères) dans Vercel (voir README), puis redéployez.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }
  // Sans mot de passe configuré, le site est en accès libre.
  if (!process.env.APP_PASSWORD?.trim()) return NextResponse.next();
  if (verifySessionToken(secret, request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (path.startsWith("/api/")) {
    return NextResponse.json({ error: "Session expirée. Reconnectez-vous.", code: "unauthenticated" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/connexion", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon.svg|apple-icon.png|icon-192.png|icon-512.png|sw.js).*)"],
};
