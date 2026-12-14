"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;
const onServer = () => null;

/**
 * Date et heure du navigateur, à la minute près ; `null` au rendu serveur.
 * Les pages pré-rendues ne figent ainsi pas la date de construction du site : sans cela, la page
 * reçue un autre jour ne correspond plus au premier rendu dans le navigateur (erreur d'hydratation).
 */
export function useClientNow(): Date | null {
  const t = useSyncExternalStore(subscribe, minuteNow, onServer);
  return t === null ? null : new Date(t);
}
