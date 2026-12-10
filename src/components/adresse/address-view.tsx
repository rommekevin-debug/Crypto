"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { IconExternal, IconGraph, IconList, IconWallet } from "@/components/ui/icons";
import { useActionBar } from "@/components/shell/action-bar";
import { rememberSheet } from "@/lib/local/recent";
import { ToneLogo } from "@/components/ui/tone-logo";
import { Card, PageHeader } from "@/components/ui/card";
import { SearchForm } from "@/app/recherche/search-form";
import { addressRef, detectAddress } from "@/lib/chains/detect";
import { detectMonero } from "@/lib/chains/monero";
import { MoneroAddressSheet, ShieldedAddressSheet } from "@/components/monero/monero-sheets";
import { detectShielded } from "@/lib/chains/formats";
import { ChainIcon } from "@/components/ui/crypto-icon";
import { ADDRESS_KIND_LABELS, type AddressKind, type Chain, CHAIN_LABELS, type EvmChain, isEvm } from "@/lib/chains/types";
import type { AddressSheet } from "@/lib/service/lookup";
import { consult } from "@/lib/local/consult";
import { paris } from "@/lib/ui/format";
import { Amount } from "@/components/ui/amount";
import { SheetSkeleton } from "@/components/ui/skeleton";
import { Term } from "@/components/help/term";
import { CopyText } from "./copy-button";
import { EurValue } from "./eur-value";
import { WatchToggle } from "@/components/watch/watch";
import { todayUtc } from "@/lib/prices/client";
import { LabelsCard, PlatformAlert, SanctionAlert } from "./labels-card";
import { TransferList } from "./transfer-list";
import { NetworkScan } from "./network-scan";
import { PisteBar, PisteProvider } from "@/components/piste/piste";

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
  const xmr = detectMonero(address);
  const shielded = detectShielded(address.trim());
  return (
    <div className="space-y-5">
      <PageHeader title="Fiche d'adresse">
        {xmr?.ok || shielded?.ok ? "Adresse reconnue, et pistes à suivre." : "Solde, historique et étiquettes de l'adresse."}{" "}
        <Link href="/" className="whitespace-nowrap text-foreground underline underline-offset-2">
          Nouvelle recherche
        </Link>
      </PageHeader>
      {!address.trim() ? (
        <div className="space-y-3 desk:max-w-3xl">
          <p className="text-sm text-muted-foreground">Collez l&apos;adresse à consulter : le réseau est reconnu automatiquement.</p>
          <SearchForm />
        </div>
      ) : xmr?.ok ? (
        <MoneroAddressSheet address={xmr.address} kind={xmr.kind} />
      ) : shielded?.ok ? (
        <ShieldedAddressSheet address={shielded.address} kind={shielded.kind} />
      ) : !detected.ok ? (
        <div className="space-y-3 desk:max-w-3xl">
          <Card className="border-destructive">
            <p className="text-sm text-destructive">{detected.error}</p>
          </Card>
          <SearchForm />
        </div>
      ) : (
        detected.kind === "evm" ? (
          <EvmAddress
            key={detected.address}
            address={detected.address}
            explicit={/^[a-z]+:/i.test(address.trim()) && isEvm(detected.chain) ? detected.chain : null}
          />
        ) : (
          <SheetLoader key={`${detected.chain}:${detected.address}`} chain={detected.chain} address={detected.address} />
        )
      )}
    </div>
  );
}

/**
 * Adresse 0x : analyse de tous les réseaux compatibles Ethereum, puis ouverture du réseau où elle a servi.
 * Si l'enquêteur a choisi un réseau (lien « réseau:0x… »), il s'affiche sans attendre l'analyse.
 */
function EvmAddress({ address, explicit }: { address: string; explicit: EvmChain | null }) {
  const [picked, setPicked] = useState<EvmChain | null>(null);
  const chain = explicit ?? picked;
  return (
    <>
      <NetworkScan address={address} current={chain} onResult={setPicked} />
      {chain && <SheetLoader key={chain} chain={chain} address={address} />}
    </>
  );
}

function SheetLoader({ chain, address }: { chain: Chain; address: string }) {
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<AddressSheet | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    window.scrollTo(0, 0);
    void (async () => {
      const r = await consult<AddressSheet>(
        "/api/adresse/fiche",
        { address: addressRef(chain, address) },
        { ttlSeconds: 120, chain, address, label: "Fiche adresse" },
      );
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
  }, [chain, address, attempt]);

  return (
    <>
      {loading && <SheetSkeleton label="Interrogation des sources… (quelques secondes)" />}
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
        <PisteProvider chain={sheet.summary.chain} address={sheet.summary.address}>
          {/* Fil rouge : collé sous l'en-tête sur téléphone et tablette ; en tête de la colonne fixe sur ordinateur. */}
          <PisteBar className="sticky top-14 -mx-4 mb-5 rounded-none border-x-0 desk:hidden" />
          {/* Ordinateur : la fiche à gauche (elle reste visible pendant qu'on parcourt la liste), les transactions à droite. */}
          <div className="space-y-5 desk:grid desk:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] desk:items-start desk:gap-8 desk:space-y-0">
          <div className="space-y-5 desk:sticky desk:top-24 desk:max-h-[calc(100dvh-7rem)] desk:overflow-y-auto desk:overscroll-contain desk:pr-1">
            <PisteBar className="hidden rounded-xl desk:flex" />
            <Summary sheet={sheet} />
          </div>
          <TransferList
            chain={sheet.summary.chain}
            address={sheet.summary.address}
            assets={sheet.assets}
            initialAsset={startAsset(sheet)}
            selfIsPlatform={sheet.labels.some((l) => l.category === "plateforme")}
          />
          </div>
        </PisteProvider>
      )}
    </>
  );
}

function Stat({ label, children, note }: { label: React.ReactNode; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="min-w-0 bg-card p-3.5">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-[15px] font-medium">{children}</dd>
      {note && <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>}
    </div>
  );
}

const dateOnly = (iso: string | null) => (iso ? iso.slice(0, 10) : "—");
const timeOnly = (iso: string | null) =>
  iso ? (
    <>
      {iso.slice(11, 19)} <Term id="utc">UTC</Term>
      <span className="block">{paris(iso)}</span>
    </>
  ) : null;

function Summary({ sheet }: { sheet: AddressSheet }) {
  const s = sheet.summary;
  const ref = addressRef(s.chain, s.address);
  useEffect(() => rememberSheet({ kind: "adresse", chain: s.chain, id: s.address, ref }), [s.chain, s.address, ref]);
  useActionBar(
    [
      // Sur téléphone, ces actions ne sont qu'ici (« Copier » est à côté de l'adresse, « Explorateur » est masqué dans la fiche).
      { label: "Explorateur", icon: IconExternal, href: s.explorerUrl, external: true },
      { label: "Liste", icon: IconList, onClick: () => document.getElementById("transactions")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
      { label: "Graphe", icon: IconGraph, href: "/graphe" },
    ],
    `adresse:${ref}`,
  );
  return (
    <>
      <SanctionAlert labels={sheet.labels} />
      <PlatformAlert chain={s.chain} address={s.address} labels={sheet.labels} />
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1.5">
              <ToneLogo icon={IconWallet} tone="var(--etabli)" size={36} />
            </span>
            <Badge variant="etabli">
              <ChainIcon chain={s.chain} size={14} />
              {CHAIN_LABELS[s.chain]}
            </Badge>
            <span className="text-xs text-muted-foreground">{ADDRESS_KIND_LABELS[sheet.kind as AddressKind]}</span>
            {s.isContract && (
              <Badge>
                <Term id="contrat">Contrat</Term>
              </Badge>
            )}
          </div>
          <CopyText text={s.address} what="Adresse" className="mt-3" />
          <div className="mt-3 hidden flex-wrap items-center gap-2 sm:flex">
            <a className={buttonVariants({ size: "sm", variant: "outline" })} href={s.explorerUrl} target="_blank" rel="noreferrer noopener">
              Explorateur <IconExternal width={14} height={14} />
            </a>
            <Term id="explorateur" icon />
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-border bg-border">
          <Stat label={<Term id="solde">Solde</Term>}>
            {s.balances.map((b) => (
              <span key={b.asset} className="block">
                <Amount raw={b.raw} decimals={b.decimals} asset={b.asset} chain={s.chain} contract={b.contract} size="sm" className="max-w-full" />
                {b.raw !== "0" && (
                  <EurValue chain={s.chain} contract={b.contract} raw={b.raw} decimals={b.decimals} date={todayUtc()} className="block text-xs font-normal" />
                )}
              </span>
            ))}
          </Stat>
          <Stat
            label={<Term id="transaction">Transactions</Term>}
            note={s.tokenTransferCount ? <>+ {s.tokenTransferCount} transferts de <Term id="jeton">jetons</Term></> : undefined}
          >
            {s.txCount !== null && s.txCount !== undefined ? <span className="mono">{s.txCount.toLocaleString("fr-FR")}</span> : <span className="text-sm text-muted-foreground">non communiqué</span>}
          </Stat>
          <Stat label="Première activité" note={s.firstSeenNote ?? timeOnly(s.firstSeen)}>
            <span className="mono">{dateOnly(s.firstSeen)}</span>
          </Stat>
          <Stat label="Dernière activité" note={timeOnly(s.lastSeen)}>
            <span className="mono">{dateOnly(s.lastSeen)}</span>
          </Stat>
        </dl>
        <p className="eyebrow border-t border-border px-4 py-2 sm:px-5">Source · {sheet.source}</p>
      </section>
      <div className="flex justify-center">
        <WatchToggle chain={s.chain} address={s.address} sheet={sheet} />
      </div>
      <Guidance sheet={sheet} />
      <LabelsCard chain={s.chain} address={s.address} labels={sheet.labels} providerTags={s.providerTags} platformsUnavailable={sheet.platformsUnavailable} />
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
        <Term id="plateforme">Plateforme</Term> : le traçage s&apos;arrête ici. Joignez à la <Term id="requisition">réquisition</Term> cette
        adresse, puis le <Term id="txid">txid</Term> et la date UTC de chaque dépôt (liste ci-dessous).
      </>
    );
  else if (cats.has("melangeur"))
    next = (
      <>
        Adresse de <Term id="melangeur">mélangeur</Term> : le lien entre ce qui entre et ce qui sort est volontairement brouillé. Tout
        flux après ce point est au mieux une hypothèse.
      </>
    );
  else if (cats.has("pont"))
    next = (
      <>
        Adresse attribuée à un <Term id="pont">pont</Term> entre blockchains : les fonds ont sans doute continué sur un autre réseau.
        Cherchez de l&apos;autre côté une arrivée de montant proche, quelques minutes après (explorateur du pont si disponible). Ce lien
        reste une hypothèse.
      </>
    );
  else if (cats.has("echange"))
    next = (
      <>
        Adresse d&apos;un <Term id="echange-decentralise">échange décentralisé</Term> : les fonds y ont été échangés contre un autre jeton.
        Ouvrez la transaction (txid) pour voir ce qui est revenu, et à quelle adresse, puis suivez ce nouvel actif. Pas de réquisition
        d&apos;identité possible ici.
      </>
    );
  else if (empty) next = <>Aucune activité connue : vérifiez l&apos;adresse (copier-coller depuis la source, en entier) et la blockchain.</>;
  else
    next = (
      <>
        Cherchez dans la liste ci-dessous la transaction qui vous intéresse (« Retrouver un paiement » : montant et jour), touchez « + Graphe », puis
        l&apos;adresse « Vers » pour suivre l&apos;argent. Arrêtez-vous à une plateforme : c&apos;est là qu&apos;une réquisition peut
        identifier le titulaire.
      </>
    );
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex gap-3 p-4">
        <ToneLogo icon={IconGraph} tone="var(--primary)" size={36} />
        <div className="text-sm">
          <p className="eyebrow">Prochaine étape</p>
          <p className="mt-1 leading-relaxed">{next}</p>
        </div>
      </div>
      <details className="border-t border-border text-sm">
        <summary className="px-4 py-3 text-[13px] text-muted-foreground">Comment lire cette fiche ?</summary>
        <ul className="list-disc space-y-1.5 px-4 pb-4 pl-9 text-[13px] leading-relaxed text-muted-foreground">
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
            Les heures sont données en <Term id="utc">UTC</Term>, la référence des blockchains, avec l&apos;heure de Paris à côté.
          </li>
          <li>Les montants sont exacts, sans arrondi.</li>
        </ul>
      </details>
    </section>
  );
}

/**
 * Onglet d'actif ouvert d'emblée : la monnaie du réseau, sauf pour une adresse qui n'a jamais bougé
 * que des jetons (adresse de dépôt, contrat) : on ouvre alors « Tous les jetons » au lieu d'une liste vide.
 */
function startAsset(sheet: AddressSheet): string | undefined {
  const s = sheet.summary;
  const nativeIdle = s.balances[0]?.contract === null && s.balances[0].raw === "0";
  const noNativeTx = s.txCount === 0 || (s.txCount === null && s.tokenTransferCount === null && !!s.lastSeen);
  if (!nativeIdle || !noNativeTx || s.tokenTransferCount === 0) return undefined;
  return sheet.assets.find((a) => a.id !== "native" && a.contract === null)?.id;
}
