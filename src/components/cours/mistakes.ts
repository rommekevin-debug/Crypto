"use client";

import { useEffect, useState } from "react";

/**
 * Questions ratées (quiz des chapitres et évaluation finale), pour « Réviser mes erreurs ».
 * Gardées dans ce navigateur uniquement ; une bonne réponse retire la question de la liste.
 */
export interface Mistake {
  slug: string;
  /** Texte de la question : identifiant stable, même si l'ordre des questions change. */
  q: string;
}
const KEY = "kryptoflux-cours-erreurs";
const EVENT = "kryptoflux-cours-erreurs";

function read(): Mistake[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter((x): x is Mistake => !!x && typeof x.slug === "string" && typeof x.q === "string").slice(0, 500)
      : [];
  } catch {
    return [];
  }
}

function write(list: Mistake[]) {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* stockage indisponible : sans conséquence */
  }
}

/** Note une réponse : ratée, la question entre dans la liste ; juste, elle en sort. */
export function recordAnswer(slug: string, q: string, correct: boolean) {
  const list = read().filter((m) => !(m.slug === slug && m.q === q));
  if (!correct) list.push({ slug, q });
  write(list);
}

export function clearMistakes() {
  write([]);
}

export function useMistakes(): Mistake[] {
  const [list, setList] = useState<Mistake[]>([]);
  useEffect(() => {
    const load = () => setList(read());
    const t = setTimeout(load, 0);
    window.addEventListener(EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENT, load);
    };
  }, []);
  return list;
}
