"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Term } from "@/components/help/term";
import { Button } from "@/components/ui/button";
import { addressRef } from "@/lib/chains/detect";
import type { Flow } from "@/lib/local/model";
import { runTrace, type TraceReport } from "@/lib/trace/run";
import { short } from "@/lib/ui/format";

/** Lancement du suivi automatique à partir d'un flux du graphe (fonds arrivés à l'adresse de destination). */
export function TracePanel({ flow }: { flow: Flow }) {
  const [open, setOpen] = useState(false);
  const [hops, setHops] = useState(3);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [report, setReport] = useState<TraceReport | null>(null);
  const abort = useRef<AbortController | null>(null);
  if (flow.kind !== "transaction" || !flow.raw || !flow.time || flow.decimals === null || !flow.asset) return null;

  async function start() {
    setBusy(true);
    setReport(null);
    abort.current = new AbortController();
    const r = await runTrace(
      { chain: flow.chain, address: flow.to, time: flow.time!, raw: flow.raw!, decimals: flow.decimals!, asset: flow.asset!, contract: flow.contract },
      { maxHops: hops, maxFlows: 25, maxBranches: 3 },
      setProgress,
      abort.current.signal,
    );
    setReport(r);
    setBusy(false);
  }

  if (!open)
    return (
      <button type="button" className="text-xs font-medium text-primary underline underline-offset-2" onClick={() => setOpen(true)}>
        Suivre automatiquement la suite →
      </button>
    );

  return (
    <div className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2.5 text-xs">
      <p className="font-medium">Suivi automatique depuis {short(flow.to)}</p>
      <p className="text-muted-foreground">
        L&apos;outil cherche les sorties qui suivent l&apos;arrivée des fonds (même actif, ordre chronologique, montant), saut après saut. Il
        s&apos;arrête à une plateforme, un <Term id="point-rupture">point de rupture</Term> ou des fonds immobiles. Les flux ajoutés sont tous
        en « Hypothèse » (pointillés) : vérifiez-les un par un.
      </p>
      <label className="flex items-center gap-2">
        Nombre de sauts
        <select value={hops} onChange={(e) => setHops(Number(e.target.value))} disabled={busy} className="min-h-9 rounded-md border border-border bg-background px-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        {!busy ? (
          <Button size="sm" variant="accent" onClick={() => void start()}>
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
            {report.proposed > report.added ? ` (${report.proposed - report.added} déjà présents)` : ""}.
          </p>
          {report.stops.length > 0 && (
            <ul className="space-y-1">
              {report.stops.map((s, i) => (
                <li key={i}>
                  <a className="mono text-primary" href={`/adresse#${addressRef(s.chain, s.address)}`}>
                    {short(s.address)}
                  </a>{" "}
                  · saut {s.hop} · {s.reason}
                  {s.category === "plateforme" && (
                    <>
                      {" "}
                      · <Link href="/requisition" className="font-medium text-primary">réquisition →</Link>
                    </>
                  )}
                </li>
              ))}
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
