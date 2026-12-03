import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { logout } from "./connexion/actions";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traceur crypto — sources ouvertes",
  description: "Outil d'aide à l'analyse de flux crypto à partir de sources ouvertes.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1e3a8a" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const protectedAccess = !!process.env.APP_PASSWORD?.trim();
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
          <nav className="mx-auto flex max-w-4xl items-center gap-1 px-3 py-2">
            <Link href="/recherche" className="mr-auto py-2 pr-1 font-semibold">
              <span className="hidden sm:inline">Traceur</span>
              <span className="sm:hidden" aria-label="Traceur">◈</span>
            </Link>
            <Link href="/recherche" className="rounded-md px-2 py-2 text-sm hover:bg-muted sm:px-3">
              Recherche
            </Link>
            <Link href="/dossiers" className="rounded-md px-2 py-2 text-sm hover:bg-muted sm:px-3">
              Dossiers
            </Link>
            <Link href="/graphe" className="rounded-md px-2 py-2 text-sm hover:bg-muted sm:px-3">
              Graphe
            </Link>
            <Link href="/aide" className="rounded-md px-2 py-2 text-sm hover:bg-muted sm:px-3">
              Aide
            </Link>
            {protectedAccess && (
              <form action={logout}>
                <button className="rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted" type="submit" title="Déconnexion">
                  Quitter
                </button>
              </form>
            )}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-4">{children}</main>
        <footer className="mx-auto max-w-4xl px-3 pb-6 text-xs text-muted-foreground">
          Document d&apos;aide à l&apos;analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent
          être confirmées par réquisition.
        </footer>
      </body>
    </html>
  );
}
