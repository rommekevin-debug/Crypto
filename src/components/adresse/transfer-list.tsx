"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Chain } from "@/lib/chains/types";
import { commonInputSuggestions } from "@/lib/providers/bitcoin/mempool";
import type { AssetOption, BtcIo, Transfer } from "@/lib/providers/types";
import type { LabelBrief, TransfersResult } from "@/lib/service/lookup";
import { useProjects } from "@/components/dossiers/use-projects";
import { consult } from "@/lib/local/consult";
import { amount, CERTAINTY_HELP, CERTAINTY_LABELS, short, utc } from "@/lib/ui/format";
import type { DossierLabel } from "@/lib/local/model";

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
        <CardTitle>Transactions</CardTitle>
        {assets.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Actif">
            {assets.map((a) => (
              <Button key={a.id} size="sm" variant={a.id === asset ? "default" : "outline"} onClick={() => setAsset(a.id)} role="tab" aria-selected={a.id === asset}>
                {a.label}
              </Button>
            ))}
          </div>
        )}
        <details className="text-sm" open={active}>
          <summary className="cursor-pointer py-2 font-medium">Filtres{active ? " (actifs)" : ""}</summary>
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
          address,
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

  const suggestions = useMemo(() => (chain === "bitcoin" ? commonInputSuggestions(items, address) : null), [chain, items, address]);

  const { projects, activeId, scratch } = useProjects();
  const labelsCtx = useMemo(() => {
    const working = projects.find((p) => p.id === activeId) ?? scratch;
    const mine: Record<string, DossierLabel[]> = {};
    for (const a of working?.addresses ?? []) if (a.chain === chain && a.labels.length) mine[a.address] = a.labels;
    return { public: cpLabels, mine };
  }, [projects, activeId, scratch, cpLabels, chain]);

  const sanctionedTx = items.filter((t) => t.counterparties.some((c) => cpLabels[c]?.some((l) => l.category === "sanction"))).length;

  return (
    <LabelsContext.Provider value={labelsCtx}>
      {sanctionedTx > 0 && (
        <div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          <p className="font-bold">⚠ {sanctionedTx} transaction(s) avec une adresse sanctionnée</p>
          <p className="text-xs">Les contreparties concernées portent le badge « SANCTION » ci-dessous.</p>
        </div>
      )}
      {suggestions && suggestions.suggestions.length > 0 && <CommonInputCard s={suggestions} />}

      {items.map((t, i) => (
        <TransferCard key={`${t.txid}-${t.contract ?? ""}-${i}`} t={t} self={address} />
      ))}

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

const LabelsContext = createContext<{ public: Record<string, LabelBrief[]>; mine: Record<string, DossierLabel[]> }>({ public: {}, mine: {} });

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

function AddressLink({ a, self }: { a: string | null; self: string }) {
  if (!a) return <span className="text-muted-foreground">(sans adresse)</span>;
  if (a === self) return <span className="mono font-semibold" title={a}>{short(a)} (cette adresse)</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <a className="mono text-primary underline-offset-2 hover:underline" href={`/adresse#${a}`} title={a}>
        {short(a)}
      </a>
      <AddressBadges a={a} />
    </span>
  );
}

function TransferCard({ t, self }: { t: Transfer; self: string }) {
  const d = DIR[t.direction];
  return (
    <Card className="space-y-2 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={d.variant}>{d.label}</Badge>
        {t.status === "failed" && <Badge variant="danger">Échouée</Badge>}
        {t.status === "pending" && <Badge>Non confirmée</Badge>}
        <span className="ml-auto text-xs text-muted-foreground">{utc(t.time)}</span>
      </div>
      <p className="mono text-base font-semibold">
        {t.direction === "out" ? "−" : "+"}
        {amount(t.raw, t.decimals, t.asset)}
      </p>
      {t.counterparties.length > 0 && (
        <div>
          <span className="text-xs text-muted-foreground">{t.direction === "out" ? "Vers" : "Depuis"} : </span>
          <span className="inline-flex flex-wrap gap-x-3">
            {t.counterparties.slice(0, 3).map((c) => (
              <AddressLink key={c} a={c} self={self} />
            ))}
            {t.counterparties.length > 3 && <span className="text-xs text-muted-foreground">+ {t.counterparties.length - 3} (voir détail)</span>}
          </span>
        </div>
      )}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground">txid</span>
        <a className="mono text-primary" href={t.explorerUrl} target="_blank" rel="noreferrer noopener" title={t.txid}>
          {short(t.txid, 10)} ↗
        </a>
        {t.blockHeight !== null && <span className="ml-auto text-muted-foreground">bloc {t.blockHeight}</span>}
      </div>
      {t.btc && <BtcDetails btc={t.btc} self={self} />}
    </Card>
  );
}

function IoList({ title, ios, self }: { title: string; ios: BtcIo[]; self: string }) {
  return (
    <div>
      <p className="font-medium">
        {title} ({ios.length})
      </p>
      <ol className="space-y-1">
        {ios.map((io, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-x-2">
            <AddressLink a={io.address} self={self} />
            <span className="mono">{amount(io.value, 8, "BTC")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function BtcDetails({ btc, self }: { btc: NonNullable<Transfer["btc"]>; self: string }) {
  return (
    <details className="rounded-md bg-muted/50 p-2 text-xs">
      <summary className="cursor-pointer py-1">
        Détail : {btc.inputs.length} entrée(s), {btc.outputs.length} sortie(s), frais {amount(btc.fee, 8, "BTC")}
      </summary>
      <div className="mt-2 space-y-3">
        <IoList title="Entrées" ios={btc.inputs} self={self} />
        <IoList title="Sorties" ios={btc.outputs} self={self} />
        <p className="text-muted-foreground">Le montant affiché est la variation nette de l&apos;adresse consultée (frais inclus pour une sortie).</p>
      </div>
    </details>
  );
}

function CommonInputCard({ s }: { s: ReturnType<typeof commonInputSuggestions> }) {
  return (
    <Card className="border-probable/50">
      <div className="mb-2 flex items-center gap-2">
        <Badge variant="probable" title={CERTAINTY_HELP.probable}>
          Probable
        </Badge>
        <span className="text-sm font-semibold">Suggestion : adresses en entrée commune</span>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">
        Ces adresses ont signé une transaction avec l&apos;adresse consultée (heuristique des entrées communes). Elles sont
        probablement contrôlées par la même entité, sans certitude (portefeuilles partagés, CoinJoin, services). Aucun regroupement
        n&apos;est appliqué. Calcul limité aux transactions chargées ci-dessous.
      </p>
      <ul className="space-y-1 text-sm">
        {s.suggestions.slice(0, 20).map((x) => (
          <li key={x.address} className="flex justify-between gap-2">
            <a className="mono text-primary" href={`/adresse#${x.address}`} title={x.address}>
              {short(x.address)}
            </a>
            <span className="text-xs text-muted-foreground">{x.txids.length} tx</span>
          </li>
        ))}
      </ul>
      {s.suggestions.length > 20 && <p className="mt-1 text-xs text-muted-foreground">+ {s.suggestions.length - 20} autres</p>}
      {s.excludedCoinJoinTxids.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">{s.excludedCoinJoinTxids.length} transaction(s) de type CoinJoin écartée(s) du calcul.</p>
      )}
    </Card>
  );
}
