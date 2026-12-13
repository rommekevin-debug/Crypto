import { Backdrop } from "@/components/shell/backdrop";
import { CommandPalette } from "@/components/shell/command-palette";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { logout } from "./connexion/actions";
import { SettingsLink, TabBar, TopNav } from "@/components/shell/nav";
import { WatchBanner } from "@/components/watch/watch";
import { Toaster } from "@/components/ui/toast";
import { OfflineSupport } from "@/components/shell/offline";
import { Logo } from "@/components/ui/icons";
import { ProjectPill } from "@/components/dossiers/project-banner";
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
  themeColor: "#1c1f24",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const protectedAccess = !!process.env.APP_PASSWORD?.trim();
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Backdrop />
        <header className="sticky top-0 z-20 border-b border-border bg-chrome text-chrome-foreground shadow-[var(--shadow-sm)]">
          <div className="mx-auto flex h-14 max-w-4xl items-center gap-3 px-4 desk:h-16 desk:max-w-none desk:gap-5 desk:px-8">
            <Link
              href="/"
              className="mr-auto flex items-center gap-2.5 desk:-order-2 desk:mr-6"
              aria-label="Kryptoflux — accueil"
            >
              <Logo />
              <span className="display text-[19px] tracking-[-0.01em]">Kryptoflux</span>
            </Link>
            <ProjectPill />
            <TopNav />
            <CommandPalette />
            <SettingsLink />
            {protectedAccess && (
              <form action={logout}>
                <button
                  className="rounded-md px-2 py-1.5 text-sm text-chrome-muted hover:text-chrome-foreground"
                  type="submit"
                  title="Déconnexion"
                >
                  Quitter
                </button>
              </form>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 pb-28 sm:pb-10 desk:max-w-[100rem] desk:px-8 desk:pt-8">
          <OfflineSupport />
          <WatchBanner />
          {children}
        </main>
        <footer className="mx-auto w-full max-w-4xl px-4 pb-28 text-[11px] leading-relaxed text-muted-foreground sm:pb-8 desk:max-w-[100rem] desk:px-8">
          <div className="border-t border-border pt-4">
            Outil d&apos;aide à l&apos;analyse fondé sur des sources ouvertes. Les attributions sont indicatives et
            doivent être confirmées par réquisition.
          </div>
        </footer>
        <TabBar />
        <Toaster />
      </body>
    </html>
  );
}
