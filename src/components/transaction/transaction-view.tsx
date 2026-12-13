"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EurValue } from "@/components/adresse/eur-value";
import { CopyText } from "@/components/adresse/copy-button";
import { useActionBar } from "@/components/shell/action-bar";
import { rememberSheet } from "@/lib/local/recent";
import { SheetSkeleton } from "@/components/ui/skeleton";
import { Term } from "@/components/help/term";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, PageHeader, SectionHead } from "@/components/ui/card";
import { SearchForm } from "@/app/recherche/search-form";
import { AnimatedTabs } from "@/components/ui/animated-tabs";
import { IconArrowIn, IconArrowOut, IconExternal, IconGraph, IconTransfer } from "@/components/ui/icons";
import { ToneLogo } from "@/components/ui/tone-logo";
import { coinJoinInfo, isBreakCategory, swapInfo } from "@/lib/breaks";
import { addressRef, detectTxid } from "@/lib/chains/detect";
import { MoneroTxSheet } from "@/components/monero/monero-sheets";
import { AssetIcon, ChainIcon, ChainName } from "@/components/ui/crypto-icon";
import { type Chain, CHAIN_LABELS, EVM_CHAINS, isEvm, NATIVE_ASSET } from "@/lib/chains/types";
import { consult } from "@/lib/local/consult";
import { addFlows, type FlowInput } from "@/lib/local/store";
import type { BtcIo, Movement, TxDetail } from "@/lib/providers/types";
import type { LabelBrief, TransactionResult } from "@/lib/service/lookup";
import { amount, CATEGORY_LABELS, short, timeUtcParis } from "@/lib/ui/format";

function readHash(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

export function TransactionView() {
  const [ref, setRef] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setRef(readHash());
    window.addEventListener("hashchange", sync);
    const t = setTimeout(sync, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  if (ref === null) return null;
  const d = detectTxid(ref);
  return (
    <div className="space-y-5">
      <PageHeader title="Fiche de transaction">
        Date, montants, expéditeurs et destinataires.{" "}
        <Link href="/" className="whitespace-nowrap text-foreground underline underline-offset-2">
          Nouvelle recherche
        </Link>
      </PageHeader>
      {!ref.trim() ? (
        <div className="space-y-3 desk:max-w-3xl">
          <p className="text-sm text-muted-foreground">
            Collez l&apos;identifiant de la transaction (<Term id="txid">txid</Term>) : le réseau est reconnu
            automatiquement.
          </p>
          <SearchForm />
        </div>
      ) : !d || !d.ok ? (
        <div className="space-y-3 desk:max-w-3xl">
          <Card className="border-destructive">
            <p className="text-sm text-destructive">
              {d && !d.ok ? d.error : "Identifiant de transaction non reconnu."}
            </p>
          </Card>
          <SearchForm />
        </div>
      ) : (
        <TxLoader key={ref} reference={ref} txid={d.txid} candidates={d.candidates} />
      )}
    </div>
  );
}

function TxLoader({ reference, txid, candidates }: { reference: string; txid: string; candidates: Chain[] }) {
  const [state, setState] = useState<{ loading: boolean; data: TransactionResult | null; error: string | null }>({
    loading: true,
    data: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const first = candidates[0];
  useEffect(() => {
    let cancelled = false;
    window.scrollTo(0, 0);
    void (async () => {
      const r = await consult<TransactionResult>(
        "/api/transaction",
        { txid: reference },
        { ttlSeconds: 300, chain: first ?? "bitcoin", address: `tx:${txid}`, label: "Transaction" },
      );
      if (cancelled) return;
      setState(r.ok ? { loading: false, data: r.data, error: null } : { loading: false, data: null, error: r.error });
    })();
    return () => {
      cancelled = true;
    };
  }, [reference, txid, first, attempt]);

  const evm = !!first && isEvm(first);
  const current = state.data?.tx?.chain ?? first;
  return (
    <>
      {evm && (
        <nav aria-label="Réseau" className="space-y-1.5">
          <p className="eyebrow">
            <Term id="reseau-evm">Réseau</Term>
          </p>
          <AnimatedTabs
            label="Réseau de la transaction"
            value={current}
            onChange={(c) => {
              window.location.hash = c === "ethereum" ? txid : `${c}:${txid}`;
            }}
            items={EVM_CHAINS.map((c) => ({ id: c, label: <ChainName chain={c} /> }))}
          />
        </nav>
      )}
      {state.loading && <SheetSkeleton label="Recherche de la transaction… (quelques secondes)" />}
      {state.error && (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{state.error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => (setState({ loading: true, data: null, error: null }), setAttempt((n) => n + 1))}
          >
            Réessayer
          </Button>
        </Card>
      )}
      {state.data && !state.data.tx && !state.data.monero && (
        <Card className="space-y-1 text-sm">
          <p className="font-medium">Transaction introuvable.</p>
          <p className="text-muted-foreground">
            Cherchée sur :{" "}
            {[...state.data.tried.map((c) => CHAIN_LABELS[c]), ...(state.data.triedMonero ? ["Monero"] : [])].join(
              ", ",
            ) || "aucun réseau disponible"}
            . Vérifiez l&apos;identifiant (copié-collé en entier){evm ? " ou choisissez un autre réseau ci-dessus" : ""}
            .
          </p>
          {(state.data.unavailable.length > 0 || state.data.moneroUnavailable) && (
            <p className="text-muted-foreground">
              Non vérifié (source indisponible ou limite atteinte, réessayez plus tard) :{" "}
              {[
                ...state.data.unavailable.map((c) => CHAIN_LABELS[c]),
                ...(state.data.moneroUnavailable ? ["Monero"] : []),
              ].join(", ")}
              .
            </p>
          )}
        </Card>
      )}
      {state.data?.tx && <TxSheet tx={state.data.tx} labels={state.data.labels} />}
      {state.data?.monero && <MoneroTxSheet tx={state.data.monero} />}
    </>
  );
}

const STATUS = { confirmed: null, pending: "Non confirmée", failed: "Échouée" } as const;

function TxSheet({ tx, labels }: { tx: TxDetail; labels: Record<string, LabelBrief[]> }) {
  const ref = `${tx.chain}:${tx.txid}`;
  useEffect(() => rememberSheet({ kind: "transaction", chain: tx.chain, id: tx.txid, ref }), [tx.chain, tx.txid, ref]);
  useActionBar(
    [
      // Sur téléphone, ces actions ne sont qu'ici (« Copier » est à côté du txid, l'accueil est le bouton rond).
      { label: "Explorateur", icon: IconExternal, href: tx.explorerUrl, external: true },
      { label: "Graphe", icon: IconGraph, href: "/graphe" },
    ],
    `tx:${ref}`,
  );
  return (
    // Ordinateur : la fiche à gauche (fixe pendant le défilement), les mouvements à droite.
    <div className="space-y-5 desk:grid desk:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] desk:items-start desk:gap-8 desk:space-y-0">
      <div className="space-y-5 desk:sticky desk:top-24">
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1.5">
                <ToneLogo icon={IconTransfer} tone="var(--etabli)" size={36} />
              </span>
              <Badge variant="etabli">
                <ChainIcon chain={tx.chain} size={14} />
                {CHAIN_LABELS[tx.chain]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                <Term id="transaction">Transaction</Term>
              </span>
              {STATUS[tx.status] && (
                <Badge variant={tx.status === "failed" ? "danger" : "default"}>{STATUS[tx.status]}</Badge>
              )}
            </div>
            <CopyText text={tx.txid} what="Txid" className="mt-3 break-all" />
            <div className="mt-3 hidden flex-wrap items-center gap-2 sm:flex">
              <a
                className={buttonVariants({ size: "sm", variant: "outline" })}
                href={tx.explorerUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                Explorateur <IconExternal width={14} height={14} />
              </a>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-border bg-border text-[15px]">
            <div className="bg-card p-3.5">
              <dt className="eyebrow">Date</dt>
              <dd className="mono mt-1">{tx.time ? tx.time.slice(0, 10) : "—"}</dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                {tx.time ? timeUtcParis(tx.time) : "non confirmée"}
              </dd>
            </div>
            <div className="bg-card p-3.5">
              <dt className="eyebrow">
                <Term id="bloc">Bloc</Term> · <Term id="frais">frais</Term>
              </dt>
              <dd className="mono mt-1">{tx.blockHeight ?? "—"}</dd>
              <dd className="mono mt-0.5 text-xs text-muted-foreground">
                {tx.fee ? amount(tx.fee.raw, tx.fee.decimals, tx.fee.asset) : "—"}
              </dd>
            </div>
          </dl>
          {tx.note && <p className="border-t border-border p-3.5 text-[13px] font-medium text-probable">{tx.note}</p>}
        </section>
        <BreakCard tx={tx} labels={labels} />
      </div>
      <div className="space-y-5">
        {tx.btc ? <UtxoView tx={tx} btc={tx.btc} labels={labels} /> : <Movements tx={tx} labels={labels} />}
      </div>
    </div>
  );
}

/** Point de rupture repéré dans la transaction : CoinJoin, échange de jetons, ou adresse étiquetée mélangeur / pont / échange. */
function BreakCard({ tx, labels }: { tx: TxDetail; labels: Record<string, LabelBrief[]> }) {
  const items: React.ReactNode[] = [];
  const cj = tx.btc ? coinJoinInfo(tx.btc) : null;
  if (cj)
    items.push(
      <>
        <Term id="coinjoin">CoinJoin</Term> probable : {cj.equalOutputs} sorties de{" "}
        <span className="mono">{amount(cj.value, 8, NATIVE_ASSET[tx.chain].symbol)}</span>. Les entrées appartiennent
        sans doute à plusieurs personnes : ne pas les regrouper, et tout lien vers une sortie précise reste une
        hypothèse.
      </>,
    );
  const sw = tx.btc ? null : swapInfo(tx.movements);
  if (sw)
    items.push(
      <>
        <Term id="echange-decentralise">Échange de jetons</Term> : <span className="mono">{short(sw.address)}</span> a
        cédé {sw.sent.join(", ")} et reçu {sw.received.join(", ")}. La piste continue avec le nouvel actif.
      </>,
    );
  const seen = new Set<string>();
  for (const [a, ls] of Object.entries(labels))
    for (const l of ls)
      if (isBreakCategory(l.category) && !seen.has(a)) {
        seen.add(a);
        items.push(
          <>
            <span className="mono">{short(a)}</span> : {CATEGORY_LABELS[l.category].toLowerCase()} ({l.label}).{" "}
            {l.category === "pont"
              ? "Les fonds peuvent continuer sur une autre blockchain."
              : l.category === "melangeur"
                ? "Au-delà, le suivi n'est qu'hypothèse."
                : ""}
          </>,
        );
      }
  if (items.length === 0) return null;
  return (
    <section
      role="note"
      className="rounded-xl border border-probable/40 bg-probable/10 p-4 shadow-[inset_3px_0_0] shadow-probable"
    >
      <p className="eyebrow text-probable">
        <Term id="point-rupture">Point de rupture</Term> · indice calculé
      </p>
      <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </section>
  );
}

function Addr({ chain, a, labels }: { chain: Chain; a: string | null; labels: Record<string, LabelBrief[]> }) {
  if (!a) return <span className="text-muted-foreground">(sans adresse)</span>;
  const l = labels[a] ?? [];
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <a
        className="mono text-primary underline-offset-2 hover:underline"
        href={`/adresse#${addressRef(chain, a)}`}
        title={a}
      >
        {short(a)}
      </a>
      {l.slice(0, 2).map((x, i) => (
        <Badge
          key={i}
          variant={x.category === "sanction" ? "danger" : x.certainty}
          className="max-w-48 truncate"
          title={x.source}
        >
          {x.category === "sanction" ? "SANCTION" : x.label}
        </Badge>
      ))}
    </span>
  );
}

function GraphAdd({ flows }: { flows: FlowInput[] }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (flows.length === 0) return null;
  if (state === "done")
    return (
      <Link href="/graphe" className="text-xs text-in">
        ✓ Graphe
      </Link>
    );
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-8 rounded-full px-2.5 text-xs"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        try {
          await addFlows(flows);
          setState("done");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "error" ? "Échec — réessayer" : "+ Graphe"}
    </Button>
  );
}

const baseFlow = (tx: TxDetail) => ({
  kind: "transaction" as const,
  chain: tx.chain,
  txid: tx.txid,
  time: tx.time,
  explorerUrl: tx.explorerUrl,
  certainty: "etabli" as const,
});

function Movements({ tx, labels }: { tx: TxDetail; labels: Record<string, LabelBrief[]> }) {
  const flowOf = (m: Movement): FlowInput[] =>
    m.from && m.to && tx.status !== "failed"
      ? [
          {
            ...baseFlow(tx),
            from: m.from,
            to: m.to,
            asset: m.asset,
            contract: m.contract,
            raw: m.raw,
            decimals: m.decimals,
            detail: "",
          },
        ]
      : [];
  return (
    <section className="space-y-2">
      <SectionHead icon={IconTransfer} tone="var(--in)">
        Mouvements
      </SectionHead>
      {tx.movements.length === 0 ? (
        <Card className="text-sm text-muted-foreground">
          Aucun transfert de fonds dans cette transaction (appel de contrat sans transfert lisible).
        </Card>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {tx.movements.map((m, i) => (
            <li key={i} className="flex items-start gap-3 px-3.5 py-3 text-sm sm:px-4">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="mono flex items-center gap-1.5 text-[15px] font-semibold">
                  <AssetIcon chain={tx.chain} contract={m.contract} asset={m.asset} />
                  <span className="min-w-0 break-all">{amount(m.raw, m.decimals, m.asset)}</span>
                </p>
                <EurValue
                  chain={tx.chain}
                  contract={m.contract}
                  raw={m.raw}
                  decimals={m.decimals}
                  date={tx.time?.slice(0, 10) ?? null}
                  className="block text-xs"
                />
                <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                  <span className="eyebrow">De</span> <Addr chain={tx.chain} a={m.from} labels={labels} />
                </p>
                <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                  <span className="eyebrow">Vers</span> <Addr chain={tx.chain} a={m.to} labels={labels} />
                </p>
              </div>
              <GraphAdd flows={flowOf(m)} />
            </li>
          ))}
        </ul>
      )}
      {tx.truncated && (
        <p className="text-xs text-muted-foreground">
          Liste des transferts de jetons tronquée par la source : voir l&apos;explorateur.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Prochaine étape : touchez l&apos;adresse « Vers » pour ouvrir sa fiche et suivre les fonds.
      </p>
    </section>
  );
}

function UtxoView({
  tx,
  btc,
  labels,
}: {
  tx: TxDetail;
  btc: NonNullable<TxDetail["btc"]>;
  labels: Record<string, LabelBrief[]>;
}) {
  const symbol = tx.fee?.asset ?? "BTC";
  const senders = [...new Set(btc.inputs.map((i) => i.address).filter((a): a is string => !!a))];
  const detail =
    senders.length > 1
      ? `${senders.length} adresses ont payé ensemble cette transaction ; montant = valeur de la sortie.`
      : "";
  const flowsTo = (o: BtcIo): FlowInput[] =>
    o.address && tx.status !== "failed"
      ? senders
          .filter((s) => s !== o.address)
          .map((from) => ({
            ...baseFlow(tx),
            from,
            to: o.address as string,
            asset: symbol,
            contract: null,
            raw: o.value,
            decimals: 8,
            detail,
          }))
      : [];
  const list = (title: React.ReactNode, ios: BtcIo[], withGraph: boolean) => (
    <section className="space-y-2">
      <SectionHead icon={withGraph ? IconArrowOut : IconArrowIn} tone={withGraph ? "var(--out)" : "var(--in)"}>
        {title}
      </SectionHead>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {ios.map((io, i) => (
          <li key={i} className="flex items-start gap-3 px-3.5 py-2.5 text-sm sm:px-4">
            <div className="min-w-0 flex-1">
              <Addr chain={tx.chain} a={io.address} labels={labels} />
              <p className="mono text-[13px]">
                <AssetIcon
                  chain={tx.chain}
                  contract={null}
                  asset={symbol}
                  size={14}
                  className="mr-1 inline-block align-[-2px]"
                />
                {amount(io.value, 8, symbol)}{" "}
                <EurValue
                  chain={tx.chain}
                  contract={null}
                  raw={io.value}
                  decimals={8}
                  date={tx.time?.slice(0, 10) ?? null}
                  className="text-xs"
                />
              </p>
            </div>
            {withGraph && <GraphAdd flows={flowsTo(io)} />}
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <>
      {/* Ordinateur : entrées et sorties côte à côte, l'argent se lit de gauche à droite. */}
      <div className="space-y-5 desk:grid desk:grid-cols-2 desk:items-start desk:gap-6 desk:space-y-0">
        {list(<Term id="entrees-sorties">Entrées (payeurs)</Term>, btc.inputs, false)}
        {list("Sorties (destinataires)", btc.outputs, true)}
      </div>
      <p className="text-xs text-muted-foreground">
        Une sortie peut être la <Term id="monnaie-rendue">monnaie rendue</Term> au payeur. « + Graphe » relie les
        payeurs à la sortie choisie.
      </p>
    </>
  );
}
