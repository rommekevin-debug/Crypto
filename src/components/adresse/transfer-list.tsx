"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHead } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type Chain, isUtxo, NATIVE_ASSET } from "@/lib/chains/types";
import { addressRef } from "@/lib/chains/detect";
import { commonInputSuggestions } from "@/lib/providers/bitcoin/mempool";
import type { AssetOption, BtcIo, Transfer } from "@/lib/providers/types";
import type { LabelBrief, TransfersResult } from "@/lib/service/lookup";
import { useProjects } from "@/components/dossiers/use-projects";
import { consult } from "@/lib/local/consult";
import { amount, CERTAINTY_HELP, CERTAINTY_LABELS, short, pl } from "@/lib/ui/format";
import type { DossierLabel } from "@/lib/local/model";
import { addFlows, recordSeen } from "@/lib/local/store";
import { lookalikes, transferToFlows } from "@/lib/graph/flows";
import { Term } from "@/components/help/term";
import { coinJoinInfo } from "@/lib/breaks";
import { EurValue } from "./eur-value";
import { TraceRunner } from "@/components/graph/trace-panel";
import type { Arrival } from "@/lib/trace/plan";
import { IconArrowIn, IconArrowOut, IconExternal, IconList } from "@/components/ui/icons";

interface Filters {
  from: string;
  to: string;
  minAmount: string;
}
const EMPTY: Filters = { from: "", to: "", minAmount: "" };

export function TransferList({ chain, address, assets }: { chain: Chain; address: string; assets: AssetOption[] }) {
  const [asset, setAsset] = useState(assets[0]?.id ?? "native");
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const active = !!(filters.from || filters.to || filters.minAmount);

  return (
    <div className="space-y-3">
      <Card>
        <CardHead icon={IconList} tone="var(--in)" eyebrow="Historique" title={<Term id="transaction">Transactions</Term>} className="mb-1" />
        <p className="mb-3 text-[13px] text-muted-foreground">Touchez une adresse pour la suivre ; « + Graphe » ajoute la transaction au schéma.</p>
        {assets.length > 1 && (
          <div className="mb-2 inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5" role="tablist" aria-label="Actif">
            {assets.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAsset(a.id)}
                role="tab"
                aria-selected={a.id === asset}
                className={`min-h-9 shrink-0 rounded-md px-3 text-[13px] whitespace-nowrap transition-colors ${a.id === asset ? "bg-card font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
        {assets.length > 1 && (
          <p className="mb-2 text-xs text-muted-foreground">
            <Term id="jeton">Jetons</Term> : <Term id="usdt">USDT</Term> · <Term id="stablecoin">stablecoin</Term> ·{" "}
            {chain === "tron" ? <Term id="trc20">TRC-20</Term> : chain === "solana" ? <Term id="spl">SPL</Term> : <Term id="erc20">ERC-20</Term>}
          </p>
        )}
        <details className="text-sm" open={active}>
          <summary className="py-2 text-[13px] font-medium">
            Filtres
            {active && <Badge variant="etabli">actifs</Badge>}
          </summary>
          <form
            className="grid grid-cols-2 gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              setFilters(draft);
            }}
          >
            <label className="text-xs">
              Du (UTC)
              <Input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
            </label>
            <label className="text-xs">
              Au (UTC, inclus)
              <Input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
            </label>
            <label className="col-span-2 text-xs">
              Montant minimal ({assets.find((a) => a.id === asset)?.label ?? ""})
              <Input inputMode="decimal" placeholder="ex. 0,5" value={draft.minAmount} onChange={(e) => setDraft({ ...draft, minAmount: e.target.value })} />
            </label>
            <Button type="submit" size="sm">
              Appliquer
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setDraft(EMPTY);
                setFilters(EMPTY);
              }}
            >
              Effacer
            </Button>
          </form>
        </details>
      </Card>
      {/* La clé remet la liste à zéro quand l'actif ou les filtres changent. */}
      <Results key={`${asset}|${filters.from}|${filters.to}|${filters.minAmount}`} chain={chain} address={address} asset={asset} filters={filters} active={active} />
    </div>
  );
}

function Results({ chain, address, asset, filters, active }: { chain: Chain; address: string; asset: string; filters: Filters; active: boolean }) {
  const [items, setItems] = useState<Transfer[]>([]);
  const [cpLabels, setCpLabels] = useState<Record<string, LabelBrief[]>>({});
  const [request, setRequest] = useState<{ cursor: string | null; n: number }>({ cursor: null, n: 0 });
  const [cursor, setCursor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const r = await consult<TransfersResult>(
        "/api/adresse/transactions",
        {
          address: addressRef(chain, address),
          asset,
          cursor: request.cursor,
          from: filters.from || null,
          to: filters.to || null,
          minAmount: filters.minAmount || null,
        },
        { ttlSeconds: request.cursor ? 86400 : 120, chain, address, label: `Transactions (${asset})` },
      );
      if (cancelled) return;
      setLoading(false);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      // Mémorise les transactions affichées dans le dossier (base des exports CSV et PDF).
      void recordSeen(
        r.data.items.map((t) => ({
          chain: t.chain,
          viewed: address,
          txid: t.txid,
          time: t.time,
          blockHeight: t.blockHeight,
          status: t.status,
          direction: t.direction,
          asset: t.asset,
          contract: t.contract,
          raw: t.raw,
          decimals: t.decimals,
          counterparties: t.counterparties.slice(0, 50),
          counterpartyCount: t.counterparties.length,
          fee: t.btc?.fee ?? null,
          explorerUrl: t.explorerUrl,
        })),
      ).catch(() => undefined);
      setItems((prev) => (request.cursor === null ? r.data.items : [...prev, ...r.data.items]));
      setCpLabels((prev) => (request.cursor === null ? (r.data.counterpartyLabels ?? {}) : { ...prev, ...(r.data.counterpartyLabels ?? {}) }));
      setCursor(r.data.nextCursor);
      setDone(!r.data.nextCursor);
      setNotice(
        r.data.truncated
          ? `${r.data.scannedItems} transactions parcourues sur ${r.data.scannedPages} pages sans compléter la recherche (limite pour ménager la source). Touchez « Continuer » pour poursuivre.`
          : null,
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [address, asset, chain, filters, request]);

  const next = (c: string | null) => {
    setLoading(true);
    setError(null);
    setRequest((r) => ({ cursor: c, n: r.n + 1 }));
  };

  const suggestions = useMemo(() => (isUtxo(chain) ? commonInputSuggestions(items, address) : null), [chain, items, address]);

  const { projects, activeId, scratch } = useProjects();
  const labelsCtx = useMemo(() => {
    const working = projects.find((p) => p.id === activeId) ?? scratch;
    const mine: Record<string, DossierLabel[]> = {};
    for (const a of working?.addresses ?? []) if (a.chain === chain && a.labels.length) mine[a.address] = a.labels;
    const inGraph = new Set((working?.flows ?? []).filter((f) => f.chain === chain && f.txid).map((f) => `${f.txid}|${f.asset ?? ""}`));
    return { public: cpLabels, mine, inGraph };
  }, [projects, activeId, scratch, cpLabels, chain]);

  // Adresses « sosies » de l'adresse consultée (empoisonnement d'adresse) parmi les contreparties chargées.
  const twins = useMemo(() => {
    const cps = new Set<string>();
    for (const t of items) {
      for (const c of t.counterparties) cps.add(c);
      for (const io of [...(t.btc?.inputs ?? []), ...(t.btc?.outputs ?? [])]) if (io.address) cps.add(io.address);
    }
    return lookalikes(cps, [address]);
  }, [items, address]);

  const sanctionedTx = items.filter((t) => t.counterparties.some((c) => cpLabels[c]?.some((l) => l.category === "sanction"))).length;

  return (
    <LabelsContext.Provider value={{ ...labelsCtx, twins }}>
      {sanctionedTx > 0 && (
        <div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          <p className="font-bold">⚠ {sanctionedTx} {pl(sanctionedTx, "transaction", "transactions")} avec une adresse sanctionnée</p>
          <p className="text-xs">Les contreparties concernées portent le badge « SANCTION » ci-dessous.</p>
        </div>
      )}
      {twins.size > 0 && (
        <div role="alert" className="rounded-lg border-2 border-probable bg-probable/10 p-3 text-sm">
          <p className="font-bold">
            ⚠ {twins.size} {pl(twins.size, "adresse", "adresses")} <Term id="sosie">{pl(twins.size, "sosie", "sosies")}</Term> de l&apos;adresse consultée
          </p>
          <p className="text-xs">
            Elles commencent et finissent comme l&apos;adresse consultée sans être identiques : signe classique d&apos;une tentative
            d&apos;empoisonnement d&apos;adresse. Comparez toujours l&apos;adresse en entier.
          </p>
        </div>
      )}
      {suggestions && suggestions.suggestions.length > 0 && <CommonInputCard s={suggestions} chain={chain} />}

      {items.length > 0 && (
        <p className="text-xs text-muted-foreground">
          <strong className="font-semibold text-foreground">Suivre</strong> → l&apos;outil enchaîne les sauts et dessine le parcours.
        </p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {items.map((t, i) => (
            <TransferCard key={`${t.txid}-${t.contract ?? ""}-${i}`} t={t} self={address} />
          ))}
        </ul>
      )}

      {!loading && items.length === 0 && !error && <p className="text-sm text-muted-foreground">Aucune transaction{active ? " ne correspond aux filtres" : ""}.</p>}
      {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
      {error && (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => next(items.length === 0 ? null : cursor)}>
            Réessayer
          </Button>
        </Card>
      )}
      {loading && <p className="animate-pulse text-sm text-muted-foreground">Chargement…</p>}
      {!loading && !done && !error && items.length > 0 && (
        <Button variant="outline" className="w-full" onClick={() => next(cursor)}>
          {notice ? "Continuer" : "Charger plus"}
        </Button>
      )}
      {!loading && done && items.length > 0 && <p className="text-center text-xs text-muted-foreground">Fin de la liste.</p>}
    </LabelsContext.Provider>
  );
}

interface ListContext {
  public: Record<string, LabelBrief[]>;
  mine: Record<string, DossierLabel[]>;
  inGraph: Set<string>;
  twins: Map<string, string>;
}
const LabelsContext = createContext<ListContext>({ public: {}, mine: {}, inGraph: new Set(), twins: new Map() });

/** Badges d'une contrepartie : étiquettes publiques (serveur) et étiquettes posées dans le dossier en cours. */
function AddressBadges({ a }: { a: string }) {
  const ctx = useContext(LabelsContext);
  const publicLabels = ctx.public[a] ?? [];
  const mine = ctx.mine[a] ?? [];
  const all = [
    ...mine.map((l) => ({ key: `d-${l.id}`, text: l.label, category: l.category, certainty: l.certainty, title: `Dossier — ${CERTAINTY_LABELS[l.certainty]}` })),
    ...publicLabels.map((l, i) => ({
      key: `p-${i}`,
      text: l.label,
      category: l.category,
      certainty: l.certainty,
      title: `${l.source} — ${CERTAINTY_LABELS[l.certainty]}${l.provenanceVerified ? "" : " (provenance non vérifiée)"}`,
    })),
  ];
  if (all.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-1 align-middle">
      {all.slice(0, 2).map((l) => (
        <Badge key={l.key} variant={l.category === "sanction" ? "danger" : l.certainty} title={l.title} className="max-w-48 truncate">
          {l.category === "sanction" ? "SANCTION" : l.text}
        </Badge>
      ))}
      {all.length > 2 && <Badge title={all.slice(2).map((l) => l.text).join(" ; ")}>+{all.length - 2}</Badge>}
    </span>
  );
}

const DIR = {
  in: { label: "Entrant", variant: "in" as const },
  out: { label: "Sortant", variant: "out" as const },
  self: { label: "Vers soi-même", variant: "default" as const },
};

function AddressLink({ a, self, chain }: { a: string | null; self: string; chain: Chain }) {
  if (!a) return <span className="text-muted-foreground">(sans adresse)</span>;
  if (a === self) return <span className="mono font-semibold" title={a}>{short(a)} (cette adresse)</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <a className="mono text-primary underline-offset-2 hover:underline" href={`/adresse#${addressRef(chain, a)}`} title={a}>
        {short(a)}
      </a>
      <TwinBadge a={a} />
      <AddressBadges a={a} />
    </span>
  );
}

function TwinBadge({ a }: { a: string }) {
  const { twins } = useContext(LabelsContext);
  const twin = twins.get(a);
  if (!twin) return null;
  return (
    <Badge variant="probable" title={`Ressemble à ${twin}`}>
      <Term id="sosie">Adresse sosie ?</Term>
    </Badge>
  );
}

/** Ajoute la transaction au graphe du dossier ouvert (ou de la consultation libre). */
function GraphButton({ t, self }: { t: Transfer; self: string }) {
  const { inGraph } = useContext(LabelsContext);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const flows = transferToFlows(t, self);
  if (flows.length === 0) return null;
  if (inGraph.has(`${t.txid}|${t.asset}`))
    return (
      <a href="/graphe" className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-in" title="Déjà dans le graphe — ouvrir le graphe">
        ✓ Graphe
      </a>
    );
  return (
    <Button
      size="sm"
      variant="outline"
      className="min-h-8 rounded-full px-2.5 text-xs"
      disabled={state === "busy"}
      title="Ajouter cette transaction au graphe des flux"
      onClick={async () => {
        setState("busy");
        try {
          await addFlows(flows);
          setState("idle");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "error" ? "Échec — réessayer" : "+ Graphe"}
    </Button>
  );
}

/** Point de départ du suivi : fonds reçus par l'adresse consultée, ou fonds arrivés chez le principal destinataire. */
function arrivalFor(t: Transfer, self: string): { start: Arrival; before: ReturnType<typeof transferToFlows> } | null {
  if (t.status !== "confirmed" || !t.time || t.direction === "self") return null;
  const flows = transferToFlows(t, self);
  if (flows.length === 0) return null;
  const base = { chain: t.chain, time: t.time, decimals: t.decimals, asset: t.asset, contract: t.contract };
  if (t.direction === "in") return { start: { ...base, address: self, raw: t.raw }, before: flows };
  const main = flows.reduce((m, f) => (BigInt(f.raw ?? "0") > BigInt(m.raw ?? "0") ? f : m));
  return { start: { ...base, address: main.to, raw: main.raw ?? t.raw }, before: flows };
}

function TransferCard({ t, self }: { t: Transfer; self: string }) {
  const d = DIR[t.direction];
  const [follow, setFollow] = useState(false);
  const trace = arrivalFor(t, self);
  const Arrow = t.direction === "in" ? IconArrowIn : IconArrowOut;
  return (
    <li className="px-3.5 py-3 text-sm sm:px-4">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${t.direction === "in" ? "bg-in/10 text-in" : t.direction === "out" ? "bg-out/10 text-out" : "bg-muted text-muted-foreground"}`}
          title={d.label}
          aria-label={d.label}
          role="img"
        >
          <Arrow width={16} height={16} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className={`mono text-[15px] font-semibold ${t.direction === "in" ? "text-in" : ""}`}>
            {t.direction === "out" ? "−" : "+"}
            {amount(t.raw, t.decimals, t.asset)}
          </p>
          <EurValue chain={t.chain} contract={t.contract} raw={t.raw} decimals={t.decimals} date={t.time?.slice(0, 10) ?? null} className="block text-xs" />
          {t.status !== "confirmed" && (
            <div className="flex gap-1.5">
              {t.status === "failed" && <Badge variant="danger">Échouée</Badge>}
              {t.status === "pending" && <Badge>Non confirmée</Badge>}
            </div>
          )}
          {t.counterparties.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px]">
              <span className="eyebrow">{t.direction === "out" ? "Vers" : "Depuis"}</span>
              {t.counterparties.slice(0, 3).map((c) => (
                <AddressLink key={c} a={c} self={self} chain={t.chain} />
              ))}
              {t.counterparties.length > 3 && <span className="text-xs text-muted-foreground">+ {t.counterparties.length - 3}</span>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-muted-foreground">
            <a className="mono inline-flex items-center gap-1 hover:text-foreground" href={t.explorerUrl} target="_blank" rel="noreferrer noopener" title={t.txid}>
              <Term id="txid">txid</Term> {short(t.txid, 6)}
              <IconExternal width={12} height={12} />
            </a>
            {t.blockHeight !== null && (
              <span className="mono">
                <Term id="bloc">bloc</Term> {t.blockHeight}
              </span>
            )}
          </div>
          {t.btc && <BtcDetails btc={t.btc} self={self} chain={t.chain} />}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <time className="mono text-right text-[11px] leading-tight text-muted-foreground" dateTime={t.time ?? undefined}>
            {t.time ? (
              <>
                {t.time.slice(0, 10)}
                <br />
                {t.time.slice(11, 16)}
              </>
            ) : (
              "—"
            )}
          </time>
          <GraphButton t={t} self={self} />
          {trace && !follow && (
            <Button
              size="sm"
              variant="outline"
              className="min-h-8 rounded-full border-primary/40 px-2.5 text-xs text-primary"
              title={t.direction === "in" ? "Suivre ces fonds après leur arrivée sur cette adresse" : "Suivre ces fonds chez le destinataire"}
              onClick={() => setFollow(true)}
            >
              Suivre
            </Button>
          )}
        </div>
      </div>
      {trace && follow && (
        <div className="mt-2.5">
          <TraceRunner
            start={trace.start}
            before={trace.before}
            defaultOpen
            cta="Suivre"
          />
        </div>
      )}
    </li>
  );
}

function IoList({ title, ios, self, chain }: { title: string; ios: BtcIo[]; self: string; chain: Chain }) {
  return (
    <div>
      <p className="font-medium">
        {title} ({ios.length})
      </p>
      <ol className="space-y-1">
        {ios.map((io, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-x-2">
            <AddressLink a={io.address} self={self} chain={chain} />
            <span className="mono">{amount(io.value, 8, NATIVE_ASSET[chain].symbol)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function BtcDetails({ btc, self, chain }: { btc: NonNullable<Transfer["btc"]>; self: string; chain: Chain }) {
  return (
    <details className="plain text-xs [&[open]]:-ml-1 [&[open]]:rounded-lg [&[open]]:bg-muted/50 [&[open]]:pl-1">
      <summary className="py-1 text-[11px] text-muted-foreground underline decoration-dotted underline-offset-[3px]">
        {btc.inputs.length} entrée{btc.inputs.length > 1 ? "s" : ""} → {btc.outputs.length} sortie{btc.outputs.length > 1 ? "s" : ""}
        {coinJoinInfo(btc) && <span className="ml-1.5 rounded bg-probable/15 px-1.5 py-0.5 font-medium text-probable no-underline">CoinJoin probable</span>}
      </summary>
      <p className="px-2.5 text-muted-foreground">
        <Term id="entrees-sorties">Entrées et sorties</Term> · <Term id="frais">frais</Term> · <Term id="monnaie-rendue">monnaie rendue</Term>
      </p>
      <div className="space-y-3 px-2.5 pt-2 pb-2.5">
        <IoList title="Entrées" ios={btc.inputs} self={self} chain={chain} />
        <IoList title="Sorties" ios={btc.outputs} self={self} chain={chain} />
        <p>
          <Term id="frais">Frais</Term> : <span className="mono">{amount(btc.fee, 8, NATIVE_ASSET[chain].symbol)}</span>
        </p>
        <p className="text-muted-foreground">Le montant affiché est la variation nette de l&apos;adresse consultée (frais inclus pour une sortie).</p>
      </div>
    </details>
  );
}

function CommonInputCard({ s, chain }: { s: ReturnType<typeof commonInputSuggestions>; chain: Chain }) {
  return (
    <Card className="border-probable/50">
      <div className="mb-2 flex items-center gap-2">
        <Badge variant="probable" title={CERTAINTY_HELP.probable}>
          <Term id="certitude">Probable</Term>
        </Badge>
        <span className="text-sm font-semibold">
          Suggestion : adresses en <Term id="entree-commune">entrée commune</Term>
        </span>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">
        Ces adresses ont signé une transaction avec l&apos;adresse consultée (heuristique des entrées communes). Elles sont
        probablement contrôlées par la même entité, sans certitude (portefeuilles partagés, CoinJoin, services). Aucun regroupement
        n&apos;est appliqué. Calcul limité aux transactions chargées ci-dessous.
      </p>
      <ul className="space-y-1 text-sm">
        {s.suggestions.slice(0, 20).map((x) => (
          <li key={x.address} className="flex justify-between gap-2">
            <a className="mono text-primary" href={`/adresse#${addressRef(chain, x.address)}`} title={x.address}>
              {short(x.address)}
            </a>
            <span className="text-xs text-muted-foreground">{x.txids.length} tx</span>
          </li>
        ))}
      </ul>
      {s.suggestions.length > 20 && <p className="mt-1 text-xs text-muted-foreground">+ {s.suggestions.length - 20} autres</p>}
      {s.excludedCoinJoinTxids.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">{s.excludedCoinJoinTxids.length} {pl(s.excludedCoinJoinTxids.length, "transaction", "transactions")} de type <Term id="coinjoin">CoinJoin</Term> {pl(s.excludedCoinJoinTxids.length, "écartée", "écartées")} du calcul.</p>
      )}
    </Card>
  );
}
