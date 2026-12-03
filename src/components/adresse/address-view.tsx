"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { detectAddress } from "@/lib/chains/detect";
import { ADDRESS_KIND_LABELS, type AddressKind, CHAIN_LABELS } from "@/lib/chains/types";
import type { AddressSheet } from "@/lib/service/lookup";
import { consult } from "@/lib/local/consult";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { amount, utc } from "@/lib/ui/format";
import { Term } from "@/components/help/term";
import { CopyButton } from "./copy-button";
import { LabelsCard, SanctionAlert } from "./labels-card";
import { TransferList } from "./transfer-list";

function readHash(): string {
  if (typeof window === "undefined") return "";
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

export function AddressView() {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setAddress(readHash());
    window.addEventListener("hashchange", sync);
    // Lecture initiale après le montage (le fragment # n'existe que dans le navigateur).
    const t = setTimeout(sync, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  if (address === null) return null;
  const detected = detectAddress(address);
  return (
    <div className="space-y-4">
      <Link href="/recherche" className="text-sm text-muted-foreground">
        ← Nouvelle recherche
      </Link>
      <ProjectBanner />
      {!detected.ok ? (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{address ? detected.error : "Aucune adresse indiquée."}</p>
        </Card>
      ) : (
        <SheetLoader key={detected.address} address={detected.address} />
      )}
    </div>
  );
}

function SheetLoader({ address }: { address: string }) {
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<AddressSheet | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    window.scrollTo(0, 0);
    void (async () => {
      const d = detectAddress(address);
      if (!d.ok) return;
      const r = await consult<AddressSheet>("/api/adresse/fiche", { address }, { ttlSeconds: 120, chain: d.chain, address, label: "Fiche adresse" });
      if (cancelled) return;
      setLoading(false);
      if (r.ok) {
        setSheet(r.data);
        setError(r.storageError ? `Résultat affiché, mais non enregistré dans le dossier : ${r.storageError}` : null);
      } else setError(r.error);
    })();
    return () => {
      cancelled = true;
    };
  }, [address, attempt]);

  return (
    <>
      {loading && <p className="animate-pulse text-sm text-muted-foreground">Interrogation des sources… (quelques secondes)</p>}
      {error && (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              setLoading(true);
              setError(null);
              setAttempt((n) => n + 1);
            }}
          >
            Réessayer
          </Button>
        </Card>
      )}
      {sheet && (
        <>
          <Summary sheet={sheet} />
          <TransferList chain={sheet.summary.chain} address={sheet.summary.address} assets={sheet.assets} />
        </>
      )}
    </>
  );
}

function Summary({ sheet }: { sheet: AddressSheet }) {
  const s = sheet.summary;
  return (
    <>
      <SanctionAlert labels={sheet.labels} />
      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge>{CHAIN_LABELS[s.chain]}</Badge>
          <span className="text-xs text-muted-foreground">{ADDRESS_KIND_LABELS[sheet.kind as AddressKind]}</span>
          {s.isContract && (
            <Badge>
              <Term id="contrat">Contrat</Term>
            </Badge>
          )}
        </div>
        <p className="mono text-sm">{s.address}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <CopyButton text={s.address} />
          <a className="inline-flex min-h-9 items-center rounded-md border border-border px-3 text-xs" href={s.explorerUrl} target="_blank" rel="noreferrer noopener">
            Explorateur public ↗
          </a>
          <Term id="explorateur" icon />
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">
            <Term id="solde">Solde</Term>
          </dt>
          <dd className="space-y-0.5">
            {s.balances.map((b) => (
              <div key={b.asset} className="mono">
                {amount(b.raw, b.decimals, b.asset)}
              </div>
            ))}
          </dd>
          <dt className="text-muted-foreground">
            <Term id="transaction">Transactions</Term>
          </dt>
          <dd>
            {s.txCount ?? <span className="text-muted-foreground">non communiqué par la source</span>}
            {s.tokenTransferCount ? (
              <>
                {" "}
                (+ {s.tokenTransferCount} transferts de <Term id="jeton">jetons</Term>)
              </>
            ) : (
              ""
            )}
          </dd>
          <dt className="text-muted-foreground">Première activité</dt>
          <dd>
            {s.firstSeen ? utc(s.firstSeen) : "—"}
            {s.firstSeenNote && <span className="block text-xs text-muted-foreground">{s.firstSeenNote}</span>}
          </dd>
          <dt className="text-muted-foreground">Dernière activité</dt>
          <dd>
            {s.lastSeen ? utc(s.lastSeen) : "—"} <Term id="utc" icon />
          </dd>
          <dt className="text-muted-foreground">Source</dt>
          <dd>{sheet.source}</dd>
        </dl>
      </Card>
      <LabelsCard chain={s.chain} address={s.address} labels={sheet.labels} providerTags={s.providerTags} />
      <Guidance sheet={sheet} />
    </>
  );
}

/** Aide contextuelle pour un enquêteur non spécialiste : lecture de la fiche et prochaine étape conseillée. */
function Guidance({ sheet }: { sheet: AddressSheet }) {
  const cats = new Set(sheet.labels.map((l) => l.category));
  const s = sheet.summary;
  const empty = s.balances.every((b) => b.raw === "0") && !s.lastSeen;
  let next: React.ReactNode;
  if (cats.has("sanction"))
    next = (
      <>
        Adresse <Term id="ofac">sanctionnée</Term> : consignez-le en procédure et signalez-le à votre hiérarchie. Les fonds qui y
        arrivent sont souvent bloqués ou blanchis par des circuits spécialisés.
      </>
    );
  else if (cats.has("plateforme"))
    next = (
      <>
        Adresse attribuée à une <Term id="plateforme">plateforme</Term> : le traçage sur la blockchain s&apos;arrête ici en général.
        Vérifiez l&apos;attribution, puis adressez une <Term id="requisition">réquisition</Term> à la plateforme avec l&apos;adresse, le{" "}
        <Term id="txid">txid</Term> et la date UTC des dépôts.
      </>
    );
  else if (cats.has("melangeur"))
    next = (
      <>
        Adresse de <Term id="melangeur">mélangeur</Term> : le lien entre ce qui entre et ce qui sort est volontairement brouillé. Tout
        flux après ce point est au mieux une hypothèse.
      </>
    );
  else if (empty) next = <>Aucune activité connue : vérifiez l&apos;adresse (copier-coller depuis la source, en entier) et la blockchain.</>;
  else
    next = (
      <>
        Cherchez dans la liste ci-dessous la transaction qui vous intéresse (filtres par date et montant), touchez « ＋ Graphe », puis
        l&apos;adresse « Vers » pour suivre l&apos;argent. Arrêtez-vous à une plateforme : c&apos;est là qu&apos;une réquisition identifie
        le titulaire.
      </>
    );
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
        <p className="font-semibold">Que faire ensuite ?</p>
        <p className="mt-1">{next}</p>
      </div>
      <details className="rounded-lg border border-border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Comment lire cette fiche ?</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Le <Term id="solde">solde</Term> est ce que l&apos;adresse détient maintenant, pas ce qu&apos;elle a reçu au total.
          </li>
          <li>
            Les <Term id="etiquette">étiquettes</Term> publiques sont des pistes. Leur <Term id="certitude">niveau de certitude</Term> indique
            leur fiabilité ; seule une réquisition permet de les confirmer.
          </li>
          <li>
            Dans la liste, <Term id="entrant-sortant">« Entrant »</Term> = argent reçu, « Sortant » = argent envoyé. L&apos;adresse en face est
            la <Term id="contrepartie">contrepartie</Term>.
          </li>
          <li>
            Les heures sont en <Term id="utc">UTC</Term> : ajoutez 1 h en hiver, 2 h en été pour l&apos;heure française.
          </li>
          <li>
            Chaque consultation est inscrite au <Term id="journal">journal</Term> du dossier avec la <Term id="reponse-brute">réponse brute</Term>{" "}
            de la source.
          </li>
        </ul>
      </details>
    </div>
  );
}
