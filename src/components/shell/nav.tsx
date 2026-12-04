"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { IconBook, IconDoc, IconEye, IconFolder, IconGraph, IconHelp, IconHome } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** `fan` : sur téléphone, rangé dans l'éventail du bouton central (la barre garde 4 onglets + le bouton). */
const ITEMS = [
  { href: "/", label: "Accueil", icon: IconHome, match: ["/", "/recherche", "/adresse", "/transaction"], fan: false, tone: "" },
  { href: "/dossiers", label: "Dossiers", icon: IconFolder, match: ["/dossiers", "/requisition"], fan: false, tone: "" },
  { href: "/graphe", label: "Graphe", icon: IconGraph, match: ["/graphe"], fan: false, tone: "" },
  { href: "/surveillance", label: "Surveillance", icon: IconEye, match: ["/surveillance"], fan: false, tone: "" },
  { href: "/procedure", label: "Procédure", icon: IconDoc, match: ["/procedure"], fan: true, tone: "var(--out)" },
  { href: "/cours", label: "Cours", icon: IconBook, match: ["/cours"], fan: true, tone: "var(--hypothese)" },
  { href: "/aide", label: "Aide", icon: IconHelp, match: ["/aide"], fan: true, tone: "var(--etabli)" },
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

type Item = (typeof ITEMS)[number];

function Tab({ i, on, alerts }: { i: Item; on: boolean; alerts: number }) {
  const Icon = i.icon;
  return (
    <li>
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
}

/** Position de chaque bulle de l'éventail : arc au-dessus du bouton central. */
const ARC = [
  { x: -92, y: -62 },
  { x: 0, y: -112 },
  { x: 92, y: -62 },
];

/**
 * Barre d'onglets du bas (téléphone) : 4 onglets et, au centre, un bouton rond qui déploie
 * en éventail les rubriques Procédure, Cours et Aide (animation coupée si le téléphone limite les animations).
 */
export function TabBar() {
  const isActive = useActive();
  const alerts = useWatchAlerts();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(path);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const bar = ITEMS.filter((i) => !i.fan);
  const fan = ITEMS.filter((i) => i.fan);
  const current = fan.find((i) => isActive(i.match));
  const CenterIcon = current?.icon;
  // Fermé dès qu'on change de page.
  const shown = open && openedOn === path;

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => firstRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [shown]);

  return (
    <>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-20 bg-black/35 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none sm:hidden",
          shown ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <nav aria-label="Navigation principale" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-chrome sm:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          <Tab i={bar[0]} on={isActive(bar[0].match)} alerts={alerts} />
          <Tab i={bar[1]} on={isActive(bar[1].match)} alerts={alerts} />
          <li className="relative flex justify-center">
            <ul id="eventail" aria-label="Autres rubriques" className="absolute bottom-[34px] left-1/2">
              {fan.map((i, k) => {
                const Icon = i.icon;
                const on = isActive(i.match);
                const style: CSSProperties = {
                  transform: shown ? `translate(${ARC[k].x}px, ${ARC[k].y}px) scale(1)` : "translate(0, 0) scale(0.2)",
                  transitionDelay: shown ? `${k * 55}ms` : "0ms",
                };
                return (
                  <li
                    key={i.href}
                    style={style}
                    className={cn(
                      "absolute bottom-0 -ml-9 w-18 transition-[transform,opacity] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none",
                      shown ? "opacity-100" : "pointer-events-none opacity-0",
                    )}
                  >
                    <Link
                      ref={k === 0 ? firstRef : undefined}
                      href={i.href}
                      tabIndex={shown ? 0 : -1}
                      aria-current={on ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span
                        className={cn("flex size-14 items-center justify-center rounded-full border-2 bg-card shadow-lg", on && "ring-2 ring-offset-2 ring-offset-background")}
                        style={{ color: i.tone, borderColor: i.tone, ["--tw-ring-color" as string]: i.tone }}
                      >
                        <Icon width={24} height={24} strokeWidth={1.7} />
                      </span>
                      <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm">{i.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              aria-expanded={shown}
              aria-controls="eventail"
              aria-label={shown ? "Fermer" : "Plus : Procédure, Cours, Aide"}
              onClick={() => {
                setOpenedOn(path);
                setOpen((o) => !(o && openedOn === path));
              }}
              className={cn(
                "relative -mt-5 flex size-14 items-center justify-center rounded-full border-4 border-chrome bg-foreground text-background shadow-lg transition-transform duration-300 active:scale-95 motion-reduce:transition-none",
                current && !shown && "ring-2 ring-foreground ring-offset-2 ring-offset-chrome",
              )}
            >
              {CenterIcon && !shown ? (
                <CenterIcon width={22} height={22} strokeWidth={1.8} />
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden
                  className={cn("transition-transform duration-300 motion-reduce:transition-none", shown && "rotate-[135deg]")}
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
              <span className="sr-only">{current ? `, page actuelle : ${current.label}` : ""}</span>
            </button>
            <span className={cn("absolute bottom-1 text-[10.5px] tracking-tight", current ? "font-medium text-chrome-foreground" : "text-chrome-muted")}>
              {current?.label ?? "Plus"}
            </span>
          </li>
          <Tab i={bar[2]} on={isActive(bar[2].match)} alerts={alerts} />
          <Tab i={bar[3]} on={isActive(bar[3].match)} alerts={alerts} />
        </ul>
      </nav>
    </>
  );
}
