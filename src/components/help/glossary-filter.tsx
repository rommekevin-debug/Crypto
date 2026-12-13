"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Champ de filtre du lexique : masque les définitions (éléments `[data-term]` voisins) qui ne contiennent pas le texte saisi. */
export function GlossaryFilter({ total }: { total: number }) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(total);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scope = ref.current?.parentElement;
    if (!scope) return;
    const needle = norm(q.trim());
    let n = 0;
    scope.querySelectorAll<HTMLElement>("[data-term]").forEach((el) => {
      const ok = !needle || norm(el.dataset.term ?? "").includes(needle);
      el.hidden = !ok;
      if (ok) n++;
    });
    setShown(n);
  }, [q]);
  return (
    <div ref={ref} className="space-y-1.5">
      <label htmlFor="lexique-filtre" className="sr-only">
        Chercher un mot du lexique
      </label>
      <Input
        id="lexique-filtre"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Chercher un mot (ex. txid, mempool…)"
        autoComplete="off"
      />
      <p className="text-xs text-muted-foreground" role="status">
        {q.trim()
          ? shown
            ? `${shown} définition${shown > 1 ? "s" : ""}`
            : "Aucune définition ne correspond."
          : `${total} définitions`}
      </p>
    </div>
  );
}
