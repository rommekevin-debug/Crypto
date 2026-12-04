"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconDoc, IconEye, IconFolder, IconGraph, IconHelp, IconHome } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Accueil", icon: IconHome, match: ["/", "/recherche", "/adresse", "/transaction"] },
  { href: "/dossiers", label: "Dossiers", icon: IconFolder, match: ["/dossiers", "/requisition"] },
  { href: "/graphe", label: "Graphe", icon: IconGraph, match: ["/graphe"] },
  { href: "/surveillance", label: "Surveillance", icon: IconEye, match: ["/surveillance"] },
  { href: "/procedure", label: "Procédure", icon: IconDoc, match: ["/procedure"], desktopOnly: true },
  { href: "/cours", label: "Cours", icon: IconBook, match: ["/cours"] },
  { href: "/aide", label: "Aide", icon: IconHelp, match: ["/aide"] },
];

/** Nombre d'adresses surveillées du dossier ouvert qui ont bougé (pastille sur l'onglet). */
function useWatchAlerts(): number {
  const { projects, activeId, scratch } = useProjects();
  const p = projects.find((x) => x.id === activeId) ?? scratch;
  return p?.addresses.filter((a) => a.watch?.alert).length ?? 0;
}

function Dot({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
      <span className="sr-only">, mouvements à lire : </span>
      {n}
    </span>
  );
}

function useActive() {
  const path = usePathname() ?? "";
  return (m: string[]) => m.some((x) => path === x || path.startsWith(`${x}/`));
}

/** Navigation d'en-tête (ordinateur et tablette). */
export function TopNav() {
  const isActive = useActive();
  const alerts = useWatchAlerts();
  return (
    <nav aria-label="Navigation principale" className="hidden items-center gap-1 sm:flex">
      {ITEMS.map((i) => {
        const on = isActive(i.match);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative px-2.5 py-1.5 text-[13px] underline-offset-[6px] transition-colors",
              on ? "font-semibold text-chrome-foreground underline decoration-2" : "text-chrome-muted hover:text-chrome-foreground",
            )}
          >
            {i.label}
            {i.href === "/surveillance" && <Dot n={alerts} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barre d'onglets du bas (téléphone), comme une application. */
export function TabBar() {
  const isActive = useActive();
  const alerts = useWatchAlerts();
  return (
    <nav
      aria-label="Navigation principale"
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-chrome sm:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-6">
        {ITEMS.filter((i) => !("desktopOnly" in i)).map((i) => {
          const on = isActive(i.match);
          const Icon = i.icon;
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 pt-2 pb-1 text-[10.5px] tracking-tight transition-colors",
                  on ? "text-chrome-foreground before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-chrome-foreground" : "text-chrome-muted",
                )}
              >
                <span className="relative flex h-7 w-11 items-center justify-center">
                  <Icon width={21} height={21} strokeWidth={on ? 1.9 : 1.4} />
                  {i.href === "/surveillance" && <Dot n={alerts} />}
                </span>
                <span className={on ? "font-medium" : ""}>{i.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
