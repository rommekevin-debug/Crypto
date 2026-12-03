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
import { addFlows, recordSeen } from "@/lib/local/store";
import { lookalikes, transferToFlows } from "@/lib/graph/flows";
import { Term } from "@/components/help/term";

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
        <CardTitle>
          <Term id="transaction">Transactions</Term>
        </CardTitle>
        <p className="mb-2 text-xs text-muted-foreground">
          Touchez une adresse pour la suivre. « ＋ Graphe » ajoute la transaction au schéma des flux. Les mots soulignés en pointillés
          s&apos;expliquent d&apos;un toucher.
        </p>
        {assets.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Actif">
            {assets.map((a) => (
              <Button key={a.id} size="sm" variant={a.id === asset ? "default" : "outline"} onClick={() => setAsset(a.id)} role="tab" aria-selected={a.id === asset}>
                {a.label}
              </Button>
            ))}
          </div>
        )}
        {assets.length > 1 && (
          <p className="mb-2 text-xs text-muted-foreground">
            <Term id="jeton">Jetons</Term> : <Term id="usdt">USDT</Term> · <Term id="stablecoin">stablecoin</Term> ·{" "}
            {chain === "tron" ? <Term id="trc20">TRC-20</Term> : <Term id="erc20">ERC-20</Term>}
          </p>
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

  const suggestions = useMemo(() => (chain === "bitcoin" ? commonInputSuggestions(items, address) : null), [chain, items, address]);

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
          <p className="font-bold">⚠ {sanctionedTx} transaction(s) avec une adresse sanctionnée</p>
          <p className="text-xs">Les contreparties concernées portent le badge « SANCTION » ci-dessous.</p>
        </div>
      )}
      {twins.size > 0 && (
        <div role="alert" className="rounded-lg border-2 border-probable bg-probable/10 p-3 text-sm">
          <p className="font-bold">
            ⚠ {twins.size} adresse(s) <Term id="sosie">sosie(s)</Term> de l&apos;adresse consultée
          </p>
          <p className="text-xs">
            Elles commencent et finissent comme l&apos;adresse consultée sans être identiques : signe classique d&apos;une tentative
            d&apos;empoisonnement d&apos;adresse. Comparez toujours l&apos;adresse en entier.
          </p>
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

function AddressLink({ a, self }: { a: string | null; self: string }) {
  if (!a) return <span className="text-muted-foreground">(sans adresse)</span>;
  if (a === self) return <span className="mono font-semibold" title={a}>{short(a)} (cette adresse)</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <a className="mono text-primary underline-offset-2 hover:underline" href={`/adresse#${a}`} title={a}>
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
      <a href="/graphe" className="inline-flex min-h-9 items-center rounded-md px-2 text-xs text-etabli">
        ✓ Dans le graphe
      </a>
    );
  return (
    <Button
      size="sm"
      variant="outline"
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
      {state === "error" ? "Échec — réessayer" : "＋ Graphe"}
    </Button>
  );
}

function TransferCard({ t, self }: { t: Transfer; self: string }) {
  const d = DIR[t.direction];
  return (
    <Card className="space-y-2 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={d.variant}>
          <Term id="entrant-sortant">{d.label}</Term>
        </Badge>
        {t.status === "failed" && <Badge variant="danger">Échouée</Badge>}
        {t.status === "pending" && <Badge>Non confirmée</Badge>}
        <span className="ml-auto text-xs text-muted-foreground">
          {utc(t.time)} <Term id="utc" icon />
        </span>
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
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">
          <Term id="txid">txid</Term>
        </span>
        <a className="mono text-primary" href={t.explorerUrl} target="_blank" rel="noreferrer noopener" title={t.txid}>
          {short(t.txid, 10)} ↗
        </a>
        {t.blockHeight !== null && (
          <span className="text-muted-foreground">
            <Term id="bloc">bloc</Term> {t.blockHeight}
          </span>
        )}
        <span className="ml-auto">
          <GraphButton t={t} self={self} />
        </span>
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
      <p className="mt-1 text-muted-foreground">
        <Term id="entrees-sorties">Entrées et sorties</Term> · <Term id="frais">frais</Term> · <Term id="monnaie-rendue">monnaie rendue</Term>
      </p>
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
            <a className="mono text-primary" href={`/adresse#${x.address}`} title={x.address}>
              {short(x.address)}
            </a>
            <span className="text-xs text-muted-foreground">{x.txids.length} tx</span>
          </li>
        ))}
      </ul>
      {s.suggestions.length > 20 && <p className="mt-1 text-xs text-muted-foreground">+ {s.suggestions.length - 20} autres</p>}
      {s.excludedCoinJoinTxids.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">{s.excludedCoinJoinTxids.length} transaction(s) de type <Term id="coinjoin">CoinJoin</Term> écartée(s) du calcul.</p>
      )}
    </Card>
  );
}
