"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import {
  IconBook,
  IconDoc,
  IconEye,
  IconFolder,
  IconGraph,
  IconHelp,
  IconHome,
  IconSettings,
} from "@/components/ui/icons";
import { type BarAction, useBarActions } from "./action-bar";
import { cn } from "@/lib/utils";

/** Rubriques ; sur téléphone, toutes sont déployées en éventail depuis le bouton flottant. */
const ITEMS = [
  { href: "/", label: "Accueil", icon: IconHome, match: ["/", "/recherche", "/adresse", "/transaction"] },
  { href: "/dossiers", label: "Dossiers", icon: IconFolder, match: ["/dossiers", "/requisition"] },
  { href: "/graphe", label: "Graphe", icon: IconGraph, match: ["/graphe"] },
  { href: "/surveillance", label: "Surveillance", icon: IconEye, match: ["/surveillance"] },
  { href: "/procedure", label: "Procédure", icon: IconDoc, match: ["/procedure"] },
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
    <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-background">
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
    <nav
      aria-label="Navigation principale"
      data-tour="menu"
      className="hidden items-center gap-1 sm:flex desk:-order-1 desk:mr-auto desk:gap-2"
    >
      {ITEMS.map((i) => {
        const on = isActive(i.match);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative px-2.5 py-1.5 text-[13px] underline-offset-[6px] transition-colors desk:text-sm",
              on
                ? "font-semibold text-chrome-foreground underline decoration-2"
                : "text-chrome-muted hover:text-chrome-foreground",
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

/** Accès aux paramètres, dans la barre du haut sur tous les écrans. */
export function SettingsLink() {
  const on = usePathname() === "/parametres";
  return (
    <Link
      href="/parametres"
      aria-label="Paramètres"
      title="Paramètres"
      aria-current={on ? "page" : undefined}
      className={cn(
        "-mx-1 flex size-10 shrink-0 items-center justify-center rounded-md transition-colors",
        on ? "text-chrome-foreground" : "text-chrome-muted hover:text-chrome-foreground",
      )}
    >
      <IconSettings width={22} height={22} strokeWidth={on ? 2.1 : 1.75} />
    </Link>
  );
}

/** Rayon de l'éventail (demi-cercle au-dessus du bouton), en pixels. */
const R = 150;
const arc = (k: number, n: number) => {
  const a = Math.PI - (k * Math.PI) / (n - 1);
  return { x: Math.round(R * Math.cos(a)), y: Math.round(-R * Math.sin(a)) };
};

/**
 * Navigation sur téléphone : un bouton rond flottant, qui affiche la rubrique en cours, déploie toutes
 * les rubriques en éventail (demi-cercle), une bulle après l'autre. Animation coupée si le téléphone
 * limite les animations. Échap, le fond ou le choix d'une rubrique referment l'éventail.
 */
export function TabBar() {
  const isActive = useActive();
  const alerts = useWatchAlerts();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(path);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const current = ITEMS.find((i) => isActive(i.match));
  // Hors des rubriques de l'éventail (page Paramètres) : l'icône de la page plutôt qu'un bouton vide.
  const CurrentIcon = current?.icon ?? (path === "/parametres" ? IconSettings : IconHome);
  const shown = open && openedOn === path; // fermé dès qu'on change de page
  const bar = useBarActions();
  const hidden = useHideOnScroll() && !shown;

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
    <div className="sm:hidden">
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-20 bg-background/70 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none",
          shown ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      {bar.length > 0 && <ActionBar actions={bar} hidden={hidden} />}
      <nav
        aria-label="Navigation principale"
        className={cn(
          "fixed left-1/2 z-30 -translate-x-1/2 transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none",
          hidden ? "pointer-events-none translate-y-[140%] opacity-0" : "",
        )}
        style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bar.length ? 14 : 22}px)` }}
      >
        <ul id="eventail" className="absolute top-1/2 left-1/2">
          {ITEMS.map((i, k) => {
            const Icon = i.icon;
            const on = isActive(i.match);
            const { x, y } = arc(k, ITEMS.length);
            const style: CSSProperties = {
              transform: shown
                ? `translate(calc(-50% + ${x}px), calc(-50% + ${y - 14}px)) scale(1)`
                : "translate(-50%, -50%) scale(0.3)",
              transitionDelay: shown ? `${k * 35}ms` : `${(ITEMS.length - k) * 15}ms`,
            };
            return (
              <li
                key={i.href}
                style={style}
                className={cn(
                  "absolute top-0 left-0 w-18 transition-[transform,opacity] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none",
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
                    className={cn(
                      "relative flex size-13 items-center justify-center rounded-full border shadow-md",
                      on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground",
                    )}
                  >
                    <Icon width={22} height={22} strokeWidth={1.7} />
                    {i.href === "/surveillance" && <Dot n={alerts} />}
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-tight text-foreground">{i.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          data-tour="menu"
          aria-expanded={shown}
          aria-controls="eventail"
          aria-label={shown ? "Fermer le menu" : `Menu${current ? ` (page actuelle : ${current.label})` : ""}`}
          onClick={() => {
            setOpenedOn(path);
            setOpen((o) => !(o && openedOn === path));
          }}
          className="relative flex size-16 items-center justify-center rounded-full bg-foreground text-background shadow-xl ring-4 ring-background/80 transition-transform duration-200 active:scale-95 motion-reduce:transition-none"
        >
          <span
            className={cn(
              "absolute transition-[opacity,transform,scale] duration-300 motion-reduce:transition-none",
              shown ? "scale-50 opacity-0" : "opacity-100",
            )}
          >
            {CurrentIcon ? <CurrentIcon width={24} height={24} strokeWidth={1.8} /> : null}
          </span>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden
            className={cn(
              "absolute transition-[opacity,transform,scale] duration-300 motion-reduce:transition-none",
              shown ? "rotate-0 opacity-100" : "-rotate-90 opacity-0",
            )}
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
          {!shown && alerts > 0 && (
            <span
              className="absolute top-0.5 right-0.5 size-3 rounded-full bg-destructive ring-2 ring-foreground"
              aria-hidden
            />
          )}
        </button>
      </nav>
    </div>
  );
}

/**
 * Bouton flottant discret : il se cache quand on fait défiler vers le bas (lecture) et revient dès qu'on
 * remonte, ou en bas de page.
 */
export function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
        if (y < 80 || atBottom) setHidden(false);
        else if (y > last + 6) setHidden(true);
        else if (y < last - 6) setHidden(false);
        last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

/** Barre d'actions clés de la page, de part et d'autre du bouton de navigation. */
function ActionBar({ actions, hidden }: { actions: BarAction[]; hidden: boolean }) {
  const half = Math.ceil(actions.length / 2);
  const left = actions.slice(0, half);
  const right = actions.slice(half);
  const item = (a: BarAction) => {
    const Icon = a.icon;
    const inner = (
      <>
        <Icon width={20} height={20} strokeWidth={1.9} />
        <span className="max-w-full truncate text-[10.5px] leading-tight font-semibold">{a.label}</span>
      </>
    );
    const cls =
      "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-primary transition-[background-color,transform,scale] duration-150 active:scale-95 active:bg-primary-soft";
    return a.href && a.external ? (
      <a key={a.label} href={a.href} className={cls} target="_blank" rel="noreferrer noopener">
        {inner}
      </a>
    ) : a.href ? (
      <Link key={a.label} href={a.href} className={cls}>
        {inner}
      </Link>
    ) : (
      <button key={a.label} type="button" className={cls} onClick={a.onClick}>
        {inner}
      </button>
    );
  };
  return (
    <nav
      aria-label="Actions de la page"
      className={cn(
        "fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 px-2 pt-1 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur transition-[translate] duration-200 ease-out motion-reduce:transition-none",
        hidden && "translate-y-full",
      )}
      style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-md items-stretch gap-1">
        <div className="flex flex-1 gap-1">{left.map(item)}</div>
        <div className="w-20 shrink-0" aria-hidden />
        <div className="flex flex-1 gap-1">{right.map(item)}</div>
      </div>
    </nav>
  );
}
