"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { detectAddress } from "@/lib/chains/detect";
import { ADDRESS_KIND_LABELS, type AddressKind, CHAIN_LABELS } from "@/lib/chains/types";
import type { AddressSheet } from "@/lib/service/lookup";
import { consult } from "@/lib/local/consult";
import { ProjectBanner } from "@/components/dossiers/project-banner";
import { amount, CATEGORY_LABELS, CERTAINTY_HELP, CERTAINTY_LABELS, utc } from "@/lib/ui/format";
import { CopyButton } from "./copy-button";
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
  const sanctioned = sheet.labels.some((l) => l.category === "sanction");
  return (
    <>
      {sanctioned && (
        <div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/10 p-4 text-destructive">
          <p className="font-bold">⚠ ADRESSE SANCTIONNÉE</p>
          <p className="text-sm">Cette adresse figure sur une liste de sanctions. Voir les étiquettes ci-dessous et leur source.</p>
        </div>
      )}
      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge>{CHAIN_LABELS[s.chain]}</Badge>
          <span className="text-xs text-muted-foreground">{ADDRESS_KIND_LABELS[sheet.kind as AddressKind]}</span>
          {s.isContract && <Badge>Contrat</Badge>}
        </div>
        <p className="mono text-sm">{s.address}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <CopyButton text={s.address} />
          <a className="inline-flex min-h-9 items-center rounded-md border border-border px-3 text-xs" href={s.explorerUrl} target="_blank" rel="noreferrer noopener">
            Explorateur public ↗
          </a>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Solde</dt>
          <dd className="space-y-0.5">
            {s.balances.map((b) => (
              <div key={b.asset} className="mono">
                {amount(b.raw, b.decimals, b.asset)}
              </div>
            ))}
          </dd>
          <dt className="text-muted-foreground">Transactions</dt>
          <dd>
            {s.txCount ?? "?"}
            {s.tokenTransferCount ? ` (+ ${s.tokenTransferCount} transferts de jetons)` : ""}
          </dd>
          <dt className="text-muted-foreground">Première activité</dt>
          <dd>
            {s.firstSeen ? utc(s.firstSeen) : "—"}
            {s.firstSeenNote && <span className="block text-xs text-muted-foreground">{s.firstSeenNote}</span>}
          </dd>
          <dt className="text-muted-foreground">Dernière activité</dt>
          <dd>{s.lastSeen ? utc(s.lastSeen) : "—"}</dd>
          <dt className="text-muted-foreground">Source</dt>
          <dd>{sheet.source}</dd>
        </dl>
      </Card>
      <Card>
        <CardTitle>Étiquettes connues</CardTitle>
        {sheet.labels.length === 0 && s.providerTags.length === 0 && <p className="text-sm text-muted-foreground">Aucune étiquette connue.</p>}
        <ul className="space-y-3">
          {sheet.labels.map((l) => (
            <li key={`${l.source}-${l.label}`} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={l.category === "sanction" ? "danger" : "default"}>{CATEGORY_LABELS[l.category] ?? l.category}</Badge>
                <strong>{l.label}</strong>
                <Badge variant={l.certainty} title={CERTAINTY_HELP[l.certainty]}>
                  {CERTAINTY_LABELS[l.certainty]}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Source : {l.source}
                {l.sourceRef ? ` (${l.sourceRef})` : ""} — importée le {utc(l.importedAt)}
                {!l.provenanceVerified && " — provenance non vérifiée"}
              </p>
            </li>
          ))}
          {s.providerTags.map((t) => (
            <li key={`p-${t.label}`} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{t.label}</strong>
                <Badge variant="probable" title={CERTAINTY_HELP.probable}>
                  {CERTAINTY_LABELS.probable}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">Source : {t.source}</p>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
