"use client";

import type { Chain } from "@/lib/chains/types";
import { useEurValue } from "@/lib/prices/client";

/** « ≈ 1 234,56 € » sous un montant ; rien si l'actif n'est pas valorisable. */
export function EurValue({
  chain,
  contract,
  raw,
  decimals,
  date,
  className = "",
}: {
  chain: Chain;
  contract: string | null;
  raw: string;
  decimals: number;
  date: string | null;
  className?: string;
}) {
  const v = useEurValue(chain, contract, raw, decimals, date);
  if (v === null) return null;
  if (v === undefined) return <span className={`mono text-muted-foreground/60 ${className}`}>≈ … €</span>;
  const title =
    v.price.basis === "jour"
      ? `Cours moyen du ${v.price.from} (UTC) sur Kraken : 1 unité = ${v.price.eur.replace(".", ",")} €`
      : `Date ancienne : cours moyen de la semaine du ${v.price.from} sur Kraken : 1 unité = ${v.price.eur.replace(".", ",")} €`;
  return (
    <span className={`mono text-muted-foreground ${className}`} title={title}>
      ≈ {v.text}
      {v.price.basis === "semaine" && <sup>s</sup>}
    </span>
  );
}
