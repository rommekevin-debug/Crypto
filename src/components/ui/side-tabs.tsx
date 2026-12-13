"use client";

import type { ReactNode } from "react";
import { AnimatedTabs } from "@/components/ui/animated-tabs";

export type SideTab<T extends string> = { id: T; label: string; short: string; hint: string; icon: ReactNode };

/**
 * Onglets de rubrique partagés par les menus Dossiers et Aide.
 * Téléphone : les onglets sur une ligne, icône au-dessus d'un nom court ;
 * ordinateur et tablette : colonne à gauche, nom complet et précision en dessous.
 */
export function SideTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly SideTab<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <AnimatedTabs
      label={label}
      vertical
      pillClassName="rounded-lg"
      value={value}
      onChange={onChange}
      className="grid w-full grid-cols-5 rounded-xl md:sticky md:top-20 md:flex md:flex-col md:overflow-visible"
      tabClassName="flex min-h-15 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1.5 text-center whitespace-normal md:min-h-11 md:flex-row md:justify-start md:gap-2.5 md:px-3 md:py-2 md:text-left"
      items={tabs.map((t) => ({
        id: t.id,
        label: (
          <>
            {t.icon}
            <span className="min-w-0">
              <span className="block text-[11px] leading-tight md:hidden">{t.short}</span>
              <span className="hidden whitespace-nowrap md:block">{t.label}</span>
              <span
                className={`mono hidden truncate text-[11px] font-normal md:block ${value === t.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}
              >
                {t.hint}
              </span>
            </span>
          </>
        ),
      }))}
    />
  );
}
