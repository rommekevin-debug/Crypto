"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import { choiceClass } from "@/components/ui/choice";
import { SectionHead } from "@/components/ui/card";
import { IconGlobe } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Term } from "@/components/help/term";
import { CHAIN_LABELS, type EvmChain } from "@/lib/chains/types";
import { consult } from "@/lib/local/consult";
import type { NetworkScanEntry } from "@/lib/service/lookup";
import { amount } from "@/lib/ui/format";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

type Scan = { address: string; networks: NetworkScanEntry[] };
type Active = Extract<NetworkScanEntry, { status: "actif" | "vide" }>;

/** Réseau à ouvrir d'office : celui qui a le plus d'activité ; à défaut un solde ; à défaut Ethereum. */
export function pickNetwork(networks: NetworkScanEntry[]): EvmChain {
  const active = networks.filter((n): n is Active => n.status === "actif");
  if (active.length === 0) return "ethereum";
  const score = (n: Active) => (n.txCount ?? 0) * 10 + n.balances.filter((b) => b.raw !== "0").length;
  return [...active].sort((a, b) => score(b) - score(a) || (a.chain === "ethereum" ? -1 : 0))[0].chain;
}

/** Toujours préfixé : sans préfixe, l'adresse 0x relance l'analyse et rouvre le réseau choisi d'office. */
const link = (chain: EvmChain, address: string) => `/adresse#${chain}:${address}`;

function holdings(n: Active): string {
  // Arrondi à 4 décimales pour ce résumé ; le montant exact figure sur la fiche du réseau.
  const held = n.balances
    .filter((b) => b.raw !== "0")
    .map((b) => amount(b.raw, b.decimals, b.asset).replace(/(,\d{4})\d+/, "$1"));
  const parts = [
    n.txCount !== null ? `${n.txCount.toLocaleString("fr-FR")} opération${n.txCount > 1 ? "s" : ""}` : null,
    held.length ? held.join(" · ") : "solde nul",
  ];
  return parts.filter(Boolean).join(" · ");
}

/**
 * Une adresse 0x existe sur tous les réseaux compatibles Ethereum : on les vérifie tous d'un coup,
 * on ouvre celui où elle a servi et on masque ceux où il n'y a rien.
 */
export function NetworkScan({
  address,
  current,
  onResult,
}: {
  address: string;
  current: EvmChain | null;
  onResult: (chain: EvmChain) => void;
}) {
  const [scan, setScan] = useState<Scan | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const r = await consult<Scan>(
        "/api/adresse/reseaux",
        { address },
        {
          ttlSeconds: 300,
          chain: "ethereum",
          address,
          label: "Analyse multi-réseaux (Ethereum, Base, Arbitrum, Polygon, BNB Chain)",
        },
      );
      if (cancelled) return;
      if (r.ok) {
        setScan(r.data);
        onResult(pickNetwork(r.data.networks));
      } else {
        setError(r.error);
        onResult("ethereum");
      }
    })();
    return () => {
      cancelled = true;
    };
    // onResult est volontairement exclu : l'analyse ne se relance pas à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  if (error)
    return (
      <p className="text-xs text-muted-foreground">
        Analyse des réseaux impossible ({error}). Affichage d&apos;Ethereum.
      </p>
    );
  if (!scan)
    return (
      <section aria-busy="true" className="space-y-2 rounded-xl border border-border bg-card p-3.5">
        <p role="status" className="text-sm text-muted-foreground">
          Recherche de l&apos;adresse sur Ethereum, Base, Arbitrum, Polygon et BNB Chain…
        </p>
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </section>
    );

  const active = scan.networks.filter((n): n is Active => n.status === "actif");
  const empty = scan.networks.filter((n) => n.status === "vide");
  const unknown = scan.networks.filter(
    (n): n is Extract<NetworkScanEntry, { reason: string }> => n.status === "indisponible" || n.status === "erreur",
  );

  return (
    <section aria-label="Réseaux" className="rounded-xl border border-border bg-card p-3.5">
      <div className="mb-2">
        <SectionHead icon={IconGlobe} tone="var(--hypothese)">
          <Term id="reseau-evm">Où se trouve cette adresse</Term>
        </SectionHead>
      </div>
      {active.length === 0 ? (
        <p className="text-sm">Aucune activité trouvée sur les réseaux vérifiés.</p>
      ) : (
        <ul className="space-y-1.5 desk:grid desk:grid-cols-4 desk:gap-2 desk:space-y-0">
          {active.map((n) => {
            const on = n.chain === current;
            return (
              <li key={n.chain}>
                <a
                  href={link(n.chain, address)}
                  aria-current={on ? "page" : undefined}
                  className={choiceClass(on, "flex min-h-12 items-center gap-2.5 px-3 py-2 text-sm")}
                >
                  <ChainIcon chain={n.chain} size={20} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{CHAIN_LABELS[n.chain]}</span>
                    <span className="mono block text-xs text-muted-foreground">{holdings(n)}</span>
                  </span>
                  {on ? (
                    <span className="text-xs font-semibold text-primary">affiché</span>
                  ) : (
                    <span className="chevron" aria-hidden />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {empty.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          Aucune activité :{" "}
          {empty.map((n, i) => (
            <span key={n.chain}>
              {i > 0 && ", "}
              <a
                href={link(n.chain, address)}
                className={cn(
                  "underline decoration-border underline-offset-2",
                  n.chain === current && "font-medium text-foreground",
                )}
              >
                {CHAIN_LABELS[n.chain]}
              </a>
            </span>
          ))}
          .
        </p>
      )}
      {unknown.length > 0 && (
        <details className="plain mt-2 text-xs">
          <summary className="text-probable">
            Non vérifié : {unknown.map((n) => CHAIN_LABELS[n.chain]).join(", ")} — ne pas conclure que l&apos;adresse y
            est vide (détail)
          </summary>
          <ul className="mt-1.5 space-y-1 text-muted-foreground">
            {unknown.map((n) => (
              <li key={n.chain}>
                <span className="font-medium text-foreground">{CHAIN_LABELS[n.chain]}</span> : {n.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
