"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconScale } from "@/components/ui/icons";
import { CountUp } from "@/components/ui/count-up";
import { ToneLogo } from "@/components/ui/tone-logo";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { nodeId } from "@/lib/graph/flows";
import { addAddressLabel } from "@/lib/local/store";
import type { Project } from "@/lib/local/model";
import { computePrejudice, type Prejudice } from "@/lib/prejudice";
import { fetchPrices } from "@/lib/prices/client";
import { formatEurCents, type PriceTable, priceRequests } from "@/lib/prices/pairs";
import { postJson } from "@/lib/ui/api";
import { short, pl } from "@/lib/ui/format";

/**
 * Préjudice suivi : ce qui est sorti des adresses de la victime et où cela se trouve aujourd'hui dans le graphe
 * (plateformes à réquisitionner, points de rupture, adresses sans suite connue). Calcul local, indicatif.
 */

const eur = (c: bigint) => (c === BigInt(0) ? "0 €" : formatEurCents(c));
const pct = (c: bigint, total: bigint) => (total > BigInt(0) ? Number((c * BigInt(1000)) / total) / 10 : 0);

const TONES = {
  plateforme: "var(--etabli)",
  rupture: "var(--probable)",
  inconnu: "var(--muted-foreground)",
  retour: "var(--in)",
};

type Labels = Record<string, { label: string; category: string }[]>;

export function PrejudiceCard({ project, active }: { project: Project; active?: boolean }) {
  const [prices, setPrices] = useState<PriceTable | undefined>();
  const [labels, setLabels] = useState<Labels>({});
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const flowsKey = project.flows.map((f) => f.id).join();

  useEffect(() => {
    let stop = false;
    (async () => {
      setState("loading");
      try {
        const nodes = new Map<string, { chain: string; address: string }>();
        for (const f of project.flows)
          for (const a of [f.from, f.to]) nodes.set(nodeId(f.chain, a), { chain: f.chain, address: a });
        const [pr, lb] = await Promise.all([
          fetchPrices(priceRequests(project.flows)),
          nodes.size
            ? postJson<Labels>("/api/etiquettes", { items: [...nodes.values()].slice(0, 1000) })
            : Promise.resolve({ ok: true as const, data: {} }),
        ]);
        if (stop) return;
        setPrices(pr);
        setLabels(lb.ok ? lb.data : {});
        setState("ok");
      } catch {
        if (!stop) setState("error");
      }
    })();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recalcul quand les flux changent
  }, [flowsKey]);

  const r = useMemo(
    () => (state === "ok" ? computePrejudice(project, prices, labels) : null),
    [state, project, prices, labels],
  );

  return (
    <section className="space-y-3 rounded-xl border border-border p-3.5 sm:p-4" aria-labelledby="prejudice-titre">
      <div className="flex items-center gap-3">
        <ToneLogo icon={IconScale} tone="var(--out)" />
        <div>
          <h3 id="prejudice-titre" className="text-[15px] font-semibold">
            Préjudice suivi
          </h3>
          <p className="text-xs text-muted-foreground">
            Où est allé l&apos;argent de la victime, en euros au jour de chaque transaction.
          </p>
        </div>
      </div>
      {project.flows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ajoutez des flux au graphe pour calculer le préjudice.</p>
      ) : state === "loading" ? (
        <p className="text-sm text-muted-foreground">Calcul…</p>
      ) : state === "error" || !r ? (
        <p className="text-sm text-destructive">Cours en euros indisponibles pour le moment : réessayez plus tard.</p>
      ) : r.victims.length === 0 ? (
        <VictimPicker project={project} active={active} />
      ) : (
        <Result r={r} />
      )}
    </section>
  );
}

/** Désigner l'adresse de la victime : on propose les adresses d'où partent les fonds dans le graphe. */
function VictimPicker({ project, active }: { project: Project; active?: boolean }) {
  const [busy, setBusy] = useState(false);
  const sources = useMemo(() => {
    const incoming = new Set(project.flows.map((f) => nodeId(f.chain, f.to)));
    const seen = new Map<string, { chain: Project["flows"][number]["chain"]; address: string }>();
    for (const f of project.flows)
      if (!incoming.has(nodeId(f.chain, f.from)))
        seen.set(nodeId(f.chain, f.from), { chain: f.chain, address: f.from });
    return [...seen.values()].slice(0, 6);
  }, [project.flows]);
  if (!active)
    return (
      <p className="text-sm text-muted-foreground">Ouvrez ce dossier pour désigner l&apos;adresse de la victime.</p>
    );
  return (
    <div className="space-y-2">
      <p className="text-sm">Quelle est l&apos;adresse de la victime ?</p>
      {sources.length ? (
        <ul className="space-y-1.5">
          {sources.map((s) => (
            <li key={nodeId(s.chain, s.address)} className="flex items-center gap-2">
              <ChainIcon chain={s.chain} />
              <span className="mono min-w-0 flex-1 truncate text-[13px]">
                {short(s.address, 8)} <span className="text-muted-foreground">· {CHAIN_LABELS[s.chain]}</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await addAddressLabel(s.chain, s.address, {
                    label: "Victime",
                    category: "victime",
                    certainty: "etabli",
                    basis: "Désignée par l'enquêteur (calcul du préjudice)",
                    fromSource: null,
                  });
                  setBusy(false);
                }}
              >
                C&apos;est la victime
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">Ou posez l&apos;étiquette « victime » sur sa fiche adresse.</p>
    </div>
  );
}

function Result({ r }: { r: Prejudice }) {
  const platforms = r.platforms.reduce((s, b) => s + b.cents, BigInt(0));
  const ruptures = r.ruptures.reduce((s, b) => s + b.cents, BigInt(0));
  const parts = [
    { k: "plateforme", label: "Arrivé sur une plateforme", c: platforms, tone: TONES.plateforme },
    { k: "rupture", label: "Mélangeur ou pont", c: ruptures, tone: TONES.rupture },
    { k: "inconnu", label: "Sans suite connue", c: r.unknownTotal, tone: TONES.inconnu },
    { k: "retour", label: "Revenu à la victime", c: r.returned, tone: TONES.retour },
  ].filter((x) => x.c > BigInt(0));
  return (
    <div className="space-y-3">
      <p>
        <CountUp cents={r.total} className="display text-[26px] leading-none" />{" "}
        <span className="text-xs text-muted-foreground">
          sortis de {r.victims.length > 1 ? `${r.victims.length} adresses` : "l'adresse"} de la victime
        </span>
      </p>
      {r.total > BigInt(0) && (
        <>
          <div
            className="bar-grow flex h-3 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={parts.map((x) => `${x.label} : ${eur(x.c)}`).join(", ")}
          >
            {parts.map((x) => (
              <span key={x.k} style={{ width: `${pct(x.c, r.total)}%`, background: x.tone }} />
            ))}
          </div>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {parts.map((x) => (
              <li key={x.k} className="flex items-center gap-2 text-sm">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: x.tone }} aria-hidden />
                <span className="flex-1">{x.label}</span>
                <CountUp cents={x.c} className="mono" duration={1100} />
                <span className="w-12 text-right text-xs text-muted-foreground">
                  {pct(x.c, r.total).toLocaleString("fr-FR")} %
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {r.platforms.length > 0 && (
        <Group title="Fonds retrouvés, par plateforme" tone={TONES.plateforme}>
          {r.platforms.map((b) => (
            <li key={b.name} className="flex items-baseline gap-2">
              <span className="flex-1 font-medium">{b.name}</span>
              <span className="mono">{eur(b.cents)}</span>
            </li>
          ))}
          <li>
            <Link href="/procedure#requisition" className="text-xs underline underline-offset-4">
              Préparer la réquisition →
            </Link>
          </li>
        </Group>
      )}
      {r.ruptures.length > 0 && (
        <Group title="Points de rupture" tone={TONES.rupture}>
          {r.ruptures.map((b) => (
            <li key={b.name} className="flex items-baseline gap-2">
              <span className="flex-1">{b.name}</span>
              <span className="mono">{eur(b.cents)}</span>
            </li>
          ))}
        </Group>
      )}
      {r.unknown.length > 0 && (
        <Group title="Sans suite connue (à suivre)" tone={TONES.inconnu}>
          {r.unknown.slice(0, 8).map((u) => (
            <li key={nodeId(u.chain, u.address)} className="flex items-baseline gap-2">
              <Link
                href={`/adresse#${u.address}`}
                className="mono flex-1 truncate text-[13px] underline decoration-border underline-offset-4"
              >
                {short(u.address, 8)}
              </Link>
              <span className="mono">{eur(u.cents)}</span>
            </li>
          ))}
          {r.unknown.length > 8 && (
            <li className="text-xs text-muted-foreground">
              et {r.unknown.length - 8} {pl(r.unknown.length - 8, "autre", "autres")}
            </li>
          )}
        </Group>
      )}

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">Méthode et limites</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>
            Seuls les flux du graphe sont comptés : un flux non ajouté au graphe n&apos;existe pas pour ce calcul.
          </li>
          <li>
            Quand une adresse mélange l&apos;argent de la victime et d&apos;autres fonds, chaque sortie emporte une part
            proportionnelle (méthode indicative).
          </li>
          <li>Le suivi s&apos;arrête aux plateformes, mélangeurs et ponts (étiquettes du dossier ou publiques).</li>
          {r.unvaluedVictimFlows > 0 && (
            <li>
              {r.unvaluedVictimFlows > 1
                ? `${r.unvaluedVictimFlows} sorties de la victime sans cours en euros (jeton non coté) : non comptées.`
                : "1 sortie de la victime sans cours en euros (jeton non coté) : non comptée."}
            </li>
          )}
          {r.skippedFlows > 0 && (
            <li>
              {r.skippedFlows > 1
                ? `${r.skippedFlows} autres flux sans cours ou classés « hypothèse » : non comptés.`
                : "1 autre flux sans cours ou classé « hypothèse » : non compté."}
            </li>
          )}
          {r.weekly && <li>Certains montants utilisent un cours hebdomadaire (transactions anciennes).</li>}
          <li>Résultat indicatif, à confirmer par réquisition.</li>
        </ul>
      </details>
    </div>
  );
}

function Group({ title, tone, children }: { title: string; tone: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 pl-3" style={{ borderColor: tone }}>
      <p className="eyebrow mb-1.5">{title}</p>
      <ul className="space-y-1 text-sm">{children}</ul>
    </div>
  );
}
