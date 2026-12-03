"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBook, IconFolder, IconGraph, IconHelp, IconSearch } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/recherche", label: "Recherche", icon: IconSearch, match: ["/", "/recherche", "/adresse", "/transaction"] },
  { href: "/dossiers", label: "Dossiers", icon: IconFolder, match: ["/dossiers", "/requisition"] },
  { href: "/graphe", label: "Graphe", icon: IconGraph, match: ["/graphe"] },
  { href: "/cours", label: "Cours", icon: IconBook, match: ["/cours"] },
  { href: "/aide", label: "Aide", icon: IconHelp, match: ["/aide"] },
];

function useActive() {
  const path = usePathname() ?? "";
  return (m: string[]) => m.some((x) => path === x || path.startsWith(`${x}/`));
}

/** Navigation d'en-tête (ordinateur et tablette). */
export function TopNav() {
  const isActive = useActive();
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
              "rounded-md px-3 py-1.5 text-sm transition-colors",
              on ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barre d'onglets du bas (téléphone), comme une application. */
export function TabBar() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Navigation principale"
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur-xl sm:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((i) => {
          const on = isActive(i.match);
          const Icon = i.icon;
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={cn("flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] transition-colors", on ? "text-primary" : "text-muted-foreground")}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", on && "bg-primary/10")}>
                  <Icon width={21} height={21} strokeWidth={on ? 2 : 1.75} />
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
