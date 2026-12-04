"use client";

import { EurValue } from "@/components/adresse/eur-value";
import { Badge } from "@/components/ui/badge";
import { formatFr } from "@/lib/amounts";
import { addressRef } from "@/lib/chains/detect";
import { CHAIN_LABELS } from "@/lib/chains/types";
import type { Flow } from "@/lib/local/model";
import { CERTAINTY_LABELS, short, timeUtcParis } from "@/lib/ui/format";

/** Frise chronologique des flux du dossier, jour par jour (heures UTC). */
export function Timeline({ flows }: { flows: Flow[] }) {
  const dated = [...flows].sort((a, b) => (a.time ?? "9999").localeCompare(b.time ?? "9999"));
  const days = new Map<string, Flow[]>();
  for (const f of dated) {
    const d = f.time ? f.time.slice(0, 10) : "Sans date";
    days.set(d, [...(days.get(d) ?? []), f]);
  }
  return (
    <ol className="space-y-5" aria-label="Frise chronologique des flux">
      {[...days.entries()].map(([day, list]) => (
        <li key={day}>
          <p className="eyebrow mb-2">{day === "Sans date" ? day : new Date(`${day}T00:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
          <ol className="relative space-y-2 border-l-2 border-border pl-4">
            {list.map((f) => (
              <li key={f.id} className="relative rounded-lg border border-border bg-card p-3 text-sm">
                <span
                  className="absolute top-4 -left-[1.4rem] size-2.5 rounded-full ring-4 ring-background"
                  style={{ background: `var(--color-${f.certainty})` }}
                  aria-hidden
                />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="mono text-xs text-muted-foreground">{f.time ? timeUtcParis(f.time) : "—"}</span>
                  <Badge variant={f.certainty}>{CERTAINTY_LABELS[f.certainty]}</Badge>
                  <span className="text-xs text-muted-foreground">{CHAIN_LABELS[f.chain]}</span>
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
                      <EurValue chain={f.chain} contract={f.contract} raw={f.raw} decimals={f.decimals} date={f.time.slice(0, 10)} className="ml-2 text-xs font-normal" />
                    )}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-muted-foreground">Lien posé par l&apos;enquêteur</p>
                )}
                {f.note && <p className="mt-1 text-xs whitespace-pre-wrap">{f.note}</p>}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}
