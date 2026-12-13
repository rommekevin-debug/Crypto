"use client";

import { ChainName } from "@/components/ui/crypto-icon";
import { type CSSProperties, useEffect, useRef } from "react";
import { EurValue } from "@/components/adresse/eur-value";
import { Badge } from "@/components/ui/badge";
import { formatFr } from "@/lib/amounts";
import { addressRef } from "@/lib/chains/detect";
import type { Flow } from "@/lib/local/model";
import { CERTAINTY_LABELS, short, timeUtcParis } from "@/lib/ui/format";

/**
 * Fait apparaître chaque journée quand elle entre à l'écran : le fil se dessine, puis les flux arrivent un
 * à un. Attribut posé directement dans la page (aucun rendu React) ; tout est visible sans animation si le
 * navigateur ne sait pas observer le défilement.
 */
function useReveal(key: string) {
  const root = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const groups = [...(root.current?.querySelectorAll<HTMLElement>("[data-reveal]") ?? [])];
    if (typeof IntersectionObserver === "undefined") {
      for (const g of groups) g.setAttribute("data-shown", "");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.setAttribute("data-shown", "");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const g of groups) if (!g.hasAttribute("data-shown")) io.observe(g);
    return () => io.disconnect();
  }, [key]);
  return root;
}

/** Frise chronologique des flux du dossier, jour par jour (heures UTC), animée au défilement. */
export function Timeline({ flows }: { flows: Flow[] }) {
  const dated = [...flows].sort((a, b) => (a.time ?? "9999").localeCompare(b.time ?? "9999"));
  const days = new Map<string, Flow[]>();
  for (const f of dated) {
    const d = f.time ? f.time.slice(0, 10) : "Sans date";
    days.set(d, [...(days.get(d) ?? []), f]);
  }
  const root = useReveal(flows.map((f) => f.id).join());
  return (
    <ol ref={root} className="space-y-5" aria-label="Frise chronologique des flux">
      {[...days.entries()].map(([day, list]) => (
        <li key={day}>
          <p className="eyebrow mb-2">
            {day === "Sans date"
              ? day
              : new Date(`${day}T00:00:00Z`).toLocaleDateString("fr-FR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
          </p>
          <div data-reveal className="relative pl-4">
            <span className="tl-line absolute top-0 bottom-0 left-0 w-0.5 rounded-full bg-border" aria-hidden />
            <ol className="space-y-2">
              {list.map((f, i) => (
                <li
                  key={f.id}
                  className="tl-item relative rounded-lg border border-border bg-card p-3 text-sm"
                  style={{ "--i": Math.min(i, 8) } as CSSProperties}
                >
                  <span
                    className="tl-dot absolute top-4 -left-5 size-2.5 rounded-full ring-4 ring-background"
                    style={{ background: `var(--color-${f.certainty})` }}
                    aria-hidden
                  />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="mono text-xs text-muted-foreground">{f.time ? timeUtcParis(f.time) : "—"}</span>
                    <Badge variant={f.certainty}>{CERTAINTY_LABELS[f.certainty]}</Badge>
                    <ChainName chain={f.chain} size={14} className="text-xs text-muted-foreground" />
                  </div>
                  <p className="mt-1">
                    <a className="mono text-primary" href={`/adresse#${addressRef(f.chain, f.from)}`} title={f.from}>
                      {short(f.from)}
                    </a>{" "}
                    →{" "}
                    <a className="mono text-primary" href={`/adresse#${addressRef(f.chain, f.to)}`} title={f.to}>
                      {short(f.to)}
                    </a>
                  </p>
                  {f.kind === "transaction" && f.raw !== null && f.decimals !== null ? (
                    <p className="mono mt-0.5 font-semibold">
                      {formatFr(f.raw, f.decimals)} {f.asset}
                      {f.time && (
                        <EurValue
                          chain={f.chain}
                          contract={f.contract}
                          raw={f.raw}
                          decimals={f.decimals}
                          date={f.time.slice(0, 10)}
                          className="ml-2 text-xs font-normal"
                        />
                      )}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-muted-foreground">Lien posé par l&apos;enquêteur</p>
                  )}
                  {f.note && <p className="mt-1 text-xs whitespace-pre-wrap">{f.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </li>
      ))}
    </ol>
  );
}
