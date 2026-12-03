import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { logout } from "./connexion/actions";
import { TabBar, TopNav } from "@/components/shell/nav";
import { WatchBanner } from "@/components/watch/watch";
import { Logo } from "@/components/ui/icons";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kryptoflux — analyse de flux crypto",
  description: "Outil d'aide à l'analyse de flux crypto à partir de sources ouvertes.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  applicationName: "Kryptoflux",
  appleWebApp: { capable: true, title: "Kryptoflux", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#07080c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const protectedAccess = !!process.env.APP_PASSWORD?.trim();
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-xl">
          <div className="accent-line h-0.5" aria-hidden />
          <div className="mx-auto flex h-14 max-w-4xl items-center gap-3 px-4">
            <Link href="/" className="mr-auto flex items-center gap-2.5" aria-label="Kryptoflux — accueil">
              <Logo className="text-foreground" />
              <span className="text-[15px] font-semibold tracking-[-0.02em]">Kryptoflux</span>
              <span className="eyebrow hidden rounded border border-border px-1.5 py-px sm:inline">sources ouvertes</span>
            </Link>
            <TopNav />
            {protectedAccess && (
              <form action={logout}>
                <button className="rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground" type="submit" title="Déconnexion">
                  Quitter
                </button>
              </form>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 pb-28 sm:pb-10">
          <WatchBanner />
          {children}
        </main>
        <footer className="mx-auto w-full max-w-4xl px-4 pb-28 text-[11px] leading-relaxed text-muted-foreground sm:pb-8">
          <div className="border-t border-border pt-4">
            Document d&apos;aide à l&apos;analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être
            confirmées par réquisition.
          </div>
        </footer>
        <TabBar />
      </body>
    </html>
  );
}
