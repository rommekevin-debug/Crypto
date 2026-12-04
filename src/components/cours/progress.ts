"use client";

import { useEffect, useState } from "react";

/** Chapitres terminés, gardés dans ce navigateur seulement (confort de lecture, rien d'envoyé). */
const KEY = "kryptoflux-cours";
const EVENT = "kryptoflux-cours";

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function markDone(slug: string) {
  try {
    const s = new Set(read());
    if (s.has(slug)) return;
    s.add(slug);
    localStorage.setItem(KEY, JSON.stringify([...s]));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* stockage indisponible : sans conséquence */
  }
}

export function useDone(): Set<string> {
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => {
    const load = () => setDone(new Set(read()));
    const t = setTimeout(load, 0);
    window.addEventListener(EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENT, load);
    };
  }, []);
  return done;
}

/** Efface la progression du cours (chapitres terminés). */
export function resetProgress() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* stockage indisponible : sans conséquence */
  }
}
