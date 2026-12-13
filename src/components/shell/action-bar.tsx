"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { ToneIcon } from "@/components/ui/tone-logo";

/**
 * Barre d'actions du bas (téléphone) : une page déclare ses actions clés (4 au plus), affichées de part
 * et d'autre du bouton de navigation flottant. Elle disparaît quand la page change.
 */
export type BarAction = { label: string; icon: ToneIcon; onClick?: () => void; href?: string; external?: boolean };

let actions: BarAction[] = [];
const listeners = new Set<() => void>();
const set = (a: BarAction[]) => {
  actions = a;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const EMPTY: BarAction[] = [];

export function useBarActions(): BarAction[] {
  return useSyncExternalStore(
    subscribe,
    () => actions,
    () => EMPTY,
  );
}

/** À appeler dans une page : déclare ses actions tant qu'elle est affichée. `deps` : quand les recalculer. */
export function useActionBar(list: BarAction[] | null, key: string) {
  useEffect(() => {
    if (!list) return;
    set(list.slice(0, 4));
    return () => set([]);
    // `key` résume le contenu de la liste (les fonctions changent à chaque rendu).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
