"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Term } from "@/components/help/term";
import { Button, buttonVariants } from "@/components/ui/button";
import { addressRef } from "@/lib/chains/detect";
import type { Flow } from "@/lib/local/model";
import { addFlows, type FlowInput } from "@/lib/local/store";
import type { Arrival } from "@/lib/trace/plan";
import { runTrace, type TraceReport } from "@/lib/trace/run";
import { platformName, short } from "@/lib/ui/format";

/** Point de départ du suivi pour un flux du graphe : les fonds arrivés à l'adresse de destination. */
/** Limites de sauts proposées pour le suivi automatique (20 au plus). Flux proposés : 3 par saut au plus. */
const HOP_CHOICES = [10, 20] as const;

export function arrivalOf(flow: Flow): Arrival | null {
  if (flow.kind !== "transaction" || !flow.raw || !flow.time || flow.decimals === null || !flow.asset) return null;
  return {
    chain: flow.chain,
    address: flow.to,
    time: flow.time,
    raw: flow.raw,
    decimals: flow.decimals,
    asset: flow.asset,
    contract: flow.contract,
  };
}

/** Lancement du suivi automatique à partir d'un flux du graphe. */
export function TracePanel({ flow, defaultOpen }: { flow: Flow; defaultOpen?: boolean }) {
  const start = arrivalOf(flow);
  if (!start) return null;
  return <TraceRunner start={start} defaultOpen={defaultOpen} />;
}

/**
 * Suivi automatique des fonds à partir d'une arrivée. `before` : flux à ajouter au graphe avant de partir
 * (la transaction de départ, depuis une fiche d'adresse).
 */
export function TraceRunner({
  start,
  before,
  defaultOpen,
  autoStart,
  cta = "Suivre la suite",
}: {
  start: Arrival;
  before?: FlowInput[];
  defaultOpen?: boolean;
  /** Lance le suivi dès l'affichage (bouton « Suivre la suite » d'un message, par exemple). */
  autoStart?: boolean;
  cta?: string;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const [hops, setHops] = useState<(typeof HOP_CHOICES)[number]>(10);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [report, setReport] = useState<TraceReport | null>(null);
  const abort = useRef<AbortController | null>(null);

  async function begin() {
    setBusy(true);
    setReport(null);
    abort.current = new AbortController();
    const pre = before?.length ? await addFlows(before) : 0;
    const r = await runTrace(
      start,
      { maxHops: hops, maxFlows: hops * 3, maxBranches: 3 },
      setProgress,
      abort.current.signal,
    );
    setReport({ ...r, added: r.added + pre });
    setBusy(false);
  }

  const started = useRef(false);
  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    void begin();
    // Lancement unique au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  if (!open)
    return (
      <Button size="sm" variant="accent" onClick={() => setOpen(true)}>
        {cta}
      </Button>
    );

  return (
    <div className="fade-in space-y-2 rounded-md border border-primary/30 bg-primary-soft/60 p-2.5 text-xs">
      <p className="font-medium">Suivi automatique depuis {short(start.address)}</p>
      <p className="text-muted-foreground">
        L&apos;outil cherche les sorties qui suivent l&apos;arrivée des fonds (même actif, ordre chronologique,
        montant), saut après saut. Il s&apos;arrête à une plateforme, un{" "}
        <Term id="point-rupture">point de rupture</Term> ou des fonds immobiles. Les flux ajoutés sont tous en «
        Hypothèse » (pointillés) : vérifiez-les un par un.
      </p>
      <label className="flex items-center gap-2">
        Nombre de sauts
        <select
          value={hops}
          onChange={(e) => setHops(Number(e.target.value) === 20 ? 20 : 10)}
          disabled={busy}
          className="min-h-10 rounded-md border-[1.5px] px-2 border-foreground/25 bg-card shadow-[inset_0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-[border-color,box-shadow] duration-150 hover:border-foreground/45 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          {HOP_CHOICES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        {!busy ? (
          <Button size="sm" variant="accent" onClick={() => void begin()}>
            Lancer
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => abort.current?.abort()}>
            Arrêter
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
          Fermer
        </Button>
      </div>
      {busy && (
        <p role="status" className="text-muted-foreground">
          {progress || "Démarrage…"} (chaque consultation est inscrite au journal)
        </p>
      )}
      {report && (
        <div role="status" className="space-y-1.5 border-t border-border pt-2">
          <p className="font-medium">
            {report.added} flux ajouté{report.added > 1 ? "s" : ""} au graphe
            {report.proposed > report.added ? ` (${report.proposed - report.added} déjà présents)` : ""}.{" "}
            <Link href="/graphe" className="text-primary underline underline-offset-2">
              Voir le graphe →
            </Link>
          </p>
          {report.stops.length > 0 && (
            <ul className="space-y-1.5">
              {report.stops.map((s, i) =>
                s.category === "plateforme" && s.label && s.requestAddress ? (
                  // Le but du suivi : une plateforme qui connaît son client. Mise en évidence, avec l'adresse à requérir.
                  <li key={i} className="space-y-1.5 rounded-lg border-[1.5px] border-in/60 bg-in/10 p-2.5">
                    <p>
                      <strong className="text-in">
                        Plateforme atteinte au saut {s.hop} : {s.label}
                      </strong>{" "}
                      (
                      <a className="mono text-primary" href={`/adresse#${addressRef(s.chain, s.address)}`}>
                        {short(s.address)}
                      </a>
                      ).
                    </p>
                    <p className="text-xs">
                      Adresse à indiquer dans la réquisition :{" "}
                      <a
                        className="mono font-semibold text-primary"
                        href={`/adresse#${addressRef(s.chain, s.requestAddress)}`}
                      >
                        {short(s.requestAddress)}
                      </a>
                      {s.requestAddress === s.address
                        ? " (adresse de dépôt étiquetée)."
                        : " : la dernière adresse avant la plateforme, en général l'adresse de dépôt attribuée à un client."}
                    </p>
                    <Link
                      href={`/requisition#plateforme:${platformName(s.label)}:${addressRef(s.chain, s.requestAddress)}`}
                      className={buttonVariants({ size: "sm", className: "min-h-8 rounded-full px-3 text-xs" })}
                    >
                      Préparer la réquisition →
                    </Link>
                  </li>
                ) : (
                  <li key={i}>
                    <a className="mono text-primary" href={`/adresse#${addressRef(s.chain, s.address)}`}>
                      {short(s.address)}
                    </a>{" "}
                    · saut {s.hop} · {s.reason}
                  </li>
                ),
              )}
            </ul>
          )}
          {report.errors.map((e, i) => (
            <p key={i} className="text-destructive">
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
