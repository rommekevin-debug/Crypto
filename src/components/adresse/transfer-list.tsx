"use client";

import Link from "next/link";
import { PisteMark } from "@/components/piste/piste";
import { useRouter } from "next/navigation";
import { createContext, type RefObject, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { AnimatedTabs } from "@/components/ui/animated-tabs";
import { Card, CardHead } from "@/components/ui/card";
import { fieldClass, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { RowsSkeleton } from "@/components/ui/skeleton";
import { Amount } from "@/components/ui/amount";
import { toast } from "@/components/ui/toast";
import { formatFr } from "@/lib/amounts";
import { type Chain, isUtxo, NATIVE_ASSET } from "@/lib/chains/types";
import { addressRef } from "@/lib/chains/detect";
import { commonInputSuggestions } from "@/lib/providers/bitcoin/mempool";
import type { AssetOption, BtcIo, Transfer } from "@/lib/providers/types";
import type { LabelBrief, TransfersResult } from "@/lib/service/lookup";
import { useProjects } from "@/components/dossiers/use-projects";
import { consult } from "@/lib/local/consult";
import { amount, CERTAINTY_HELP, CERTAINTY_LABELS, paris, platformName, short, pl } from "@/lib/ui/format";
import type { DossierLabel } from "@/lib/local/model";
import { addFlows, recordSeen } from "@/lib/local/store";
import { lookalikes, transferToFlows } from "@/lib/graph/flows";
import { Term } from "@/components/help/term";
import { coinJoinInfo } from "@/lib/breaks";
import { EurValue } from "./eur-value";
import { TraceRunner } from "@/components/graph/trace-panel";
import type { Arrival } from "@/lib/trace/plan";
import {
  IconArrowIn,
  IconArrowOut,
  IconExternal,
  IconFilter,
  IconList,
  IconRoute,
  IconTarget,
} from "@/components/ui/icons";

interface Filters {
  from: string;
  to: string;
  minAmount: string;
}
const EMPTY: Filters = { from: "", to: "", minAmount: "" };

export function TransferList({
  chain,
  address,
  assets,
  initialAsset,
  selfIsPlatform = false,
}: {
  chain: Chain;
  address: string;
  assets: AssetOption[];
  initialAsset?: string;
  /** L'adresse consultée est déjà attribuée à une plateforme : pas de déduction « dépôt probable ». */
  selfIsPlatform?: boolean;
}) {
  const [asset, setAsset] = useState(initialAsset ?? assets[0]?.id ?? "native");
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [match, setMatch] = useState<Match | null>(null);
  const [dir, setDir] = useState<Dir>("all");
  const active = !!(filters.from || filters.to || filters.minAmount);
  const assetLabel = assets.find((a) => a.id === asset)?.label ?? "";
  const clear = () => {
    setDraft(EMPTY);
    setFilters(EMPTY);
    setMatch(null);
  };

  return (
    <div id="transactions" className="scroll-mt-20 space-y-3">
      <Card>
        <CardHead
          icon={IconList}
          tone="var(--in)"
          title={
            <>
              Historique des <Term id="transaction">transactions</Term>
            </>
          }
        />
        {/* Sens des fonds : filtre immédiat sur les transactions déjà chargées, sans nouvelle requête. */}
        <AnimatedTabs
          label="Sens des fonds"
          className="mb-2 grid w-full grid-cols-3"
          tabClassName="flex items-center justify-center gap-1.5 px-2"
          pillClassName={dir === "in" ? "bg-in shadow-none" : dir === "out" ? "bg-out shadow-none" : undefined}
          value={dir}
          onChange={setDir}
          items={[
            { id: "all", label: "Tous" },
            {
              id: "in",
              label: (
                <>
                  <IconArrowIn width={15} height={15} strokeWidth={2.2} className={dir === "in" ? "" : "text-in"} />
                  Entrants
                </>
              ),
            },
            {
              id: "out",
              label: (
                <>
                  <IconArrowOut width={15} height={15} strokeWidth={2.2} className={dir === "out" ? "" : "text-out"} />
                  Sortants
                </>
              ),
            },
          ]}
        />
        {assets.length > 1 && (
          <AnimatedTabs
            label="Actif"
            className="mb-2"
            value={asset}
            onChange={(id) => {
              setAsset(id);
              setMatch(null);
            }}
            items={assets.map((a) => ({ id: a.id, label: a.label }))}
          />
        )}
        {assets.length > 1 && (
          <p className="mb-2 text-xs text-muted-foreground">
            <Term id="jeton">Jetons</Term> : <Term id="usdt">USDT</Term> · <Term id="stablecoin">stablecoin</Term> ·{" "}
            {chain === "tron" ? (
              <Term id="trc20">TRC-20</Term>
            ) : chain === "solana" ? (
              <Term id="spl">SPL</Term>
            ) : chain === "ton" ? (
              "jetton (norme des jetons TON)"
            ) : (
              <Term id="erc20">ERC-20</Term>
            )}
          </p>
        )}
        <FindPayment
          assetLabel={assetLabel}
          current={match}
          onFind={(m) => {
            const f = { from: shiftDay(m.date, -1), to: shiftDay(m.date, 1), minAmount: lowerBound(m) };
            setDraft(f);
            setFilters(f);
            setMatch(m);
          }}
          onClear={clear}
        />
        <details className="border-t border-border text-sm" open={active && !match}>
          <summary className="py-2.5 text-[13px] font-medium">
            <IconFilter width={16} height={16} className="text-muted-foreground" />
            Filtres
            {active && <Badge variant="etabli">actifs</Badge>}
          </summary>
          <form
            className="grid grid-cols-2 gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              setFilters(draft);
              setMatch(null);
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
              Montant minimal ({assetLabel})
              <Input
                inputMode="decimal"
                placeholder="ex. 0,5"
                value={draft.minAmount}
                onChange={(e) => setDraft({ ...draft, minAmount: e.target.value })}
              />
            </label>
            <Button type="submit" size="sm">
              Appliquer
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={clear}>
              Effacer
            </Button>
          </form>
        </details>
      </Card>
      {/* La clé remet la liste à zéro quand l'actif ou les filtres changent. */}
      <Results
        key={`${asset}|${filters.from}|${filters.to}|${filters.minAmount}|${match ? `${match.amount}~${match.tolerance}` : ""}`}
        chain={chain}
        address={address}
        asset={asset}
        filters={filters}
        active={active}
        match={match}
        dir={dir}
        onAllDirections={() => setDir("all")}
        onClear={clear}
        selfIsPlatform={selfIsPlatform}
      />
    </div>
  );
}

type Dir = "all" | "in" | "out";
const DIR_WORDS: Record<Exclude<Dir, "all">, [string, string]> = {
  in: ["entrante", "entrantes"],
  out: ["sortante", "sortantes"],
};

/** Paiement recherché : montant (dans l'unité de l'actif), jour (AAAA-MM-JJ) et écart toléré (fraction). */
interface Match {
  amount: string;
  date: string;
  tolerance: number;
}
const TOLERANCES = [
  { v: 0.001, label: "Exact (± 0,1 %)" },
  { v: 0.02, label: "± 2 % (frais déduits)" },
  { v: 0.1, label: "± 10 %" },
];
const num = (s: string) => Number(s.replace(/\s/g, "").replace(",", "."));
const shiftDay = (d: string, n: number) =>
  new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const lowerBound = (m: Match) => {
  const v = num(m.amount) * (1 - m.tolerance);
  return v > 0 ? v.toFixed(8).replace(/0+$/, "").replace(/\.$/, "") : "";
};
/** Le montant de la transaction est-il dans l'écart toléré autour du montant recherché ? */
function isMatch(t: Transfer, m: Match): boolean {
  const target = num(m.amount);
  if (!(target > 0)) return false;
  const v = Number(
    formatFr(t.raw, t.decimals)
      .replace(/\s/g, "")
      .replace(/\u202f/g, "")
      .replace(",", "."),
  );
  return Math.abs(v - target) <= target * m.tolerance;
}

/**
 * « Retrouver un paiement » : la victime connaît le montant et le jour ; on cherche ± 1 jour autour
 * (décalage entre heure de Paris et UTC, date approximative) et dans l'écart toléré, puis on surligne.
 */
function FindPayment({
  assetLabel,
  current,
  onFind,
  onClear,
}: {
  assetLabel: string;
  current: Match | null;
  onFind: (m: Match) => void;
  onClear: () => void;
}) {
  const [amount, setAmount] = useState(current?.amount ?? "");
  const [date, setDate] = useState(current?.date ?? "");
  const [tolerance, setTolerance] = useState(current?.tolerance ?? 0.02);
  const valid = num(amount) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date);
  return (
    <details className="border-t border-border text-sm" open={!!current}>
      <summary className="py-2.5 text-[13px] font-medium">
        <IconTarget width={16} height={16} className="text-primary" />
        Retrouver un paiement (montant et date)
        {current && <Badge variant="probable">en cours</Badge>}
      </summary>
      <form
        className="grid grid-cols-2 gap-2 pt-1 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onFind({ amount: amount.trim(), date, tolerance });
        }}
      >
        <p className="col-span-2 text-xs text-muted-foreground">
          Indiquez le montant déclaré par la victime et le jour du paiement : la liste est limitée à la veille, au jour
          et au lendemain, et les paiements proches sont surlignés.
        </p>
        <label className="text-xs">
          Montant ({assetLabel})
          <Input
            inputMode="decimal"
            placeholder="ex. 1500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="text-xs">
          Jour du paiement
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="col-span-2 text-xs">
          Écart toléré
          <select
            className={`${fieldClass} text-sm`}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
          >
            {TOLERANCES.map((t) => (
              <option key={t.v} value={t.v}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" disabled={!valid}>
          Rechercher
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onClear} disabled={!current}>
          Annuler la recherche
        </Button>
      </form>
    </details>
  );
}

function Results({
  chain,
  address,
  asset,
  filters,
  active,
  match,
  dir,
  onAllDirections,
  onClear,
  selfIsPlatform,
}: {
  chain: Chain;
  address: string;
  asset: string;
  filters: Filters;
  active: boolean;
  match: Match | null;
  dir: Dir;
  onAllDirections: () => void;
  onClear: () => void;
  selfIsPlatform: boolean;
}) {
  const [items, setItems] = useState<Transfer[]>([]);
  const [live, setLive] = useState<Transfer[]>([]); // transactions reçues pendant la lecture en cours
  const [progress, setProgress] = useState<Progress | null>(null);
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
        {
          ttlSeconds: request.cursor ? 86400 : 120,
          chain,
          address,
          label: `Transactions (${asset})`,
          onEvent: (e) => {
            if (cancelled) return;
            if (e.type === "progress") setProgress(e as unknown as Progress);
            else if (e.type === "page") {
              const p = e as unknown as { page: number; maxPages: number; items: Transfer[]; scannedItems: number };
              setLive((prev) => [...prev, ...p.items]);
              setProgress({ page: p.page + 1, maxPages: p.maxPages, done: 0, total: 0, scannedItems: p.scannedItems });
            }
          },
        },
      );
      if (cancelled) return;
      setLoading(false);
      setLive([]);
      setProgress(null);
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
          ...(t.note ? { note: t.note.slice(0, 300) } : {}),
        })),
      ).catch(() => undefined);
      setItems((prev) => (request.cursor === null ? r.data.items : [...prev, ...r.data.items]));
      setCpLabels((prev) =>
        request.cursor === null ? (r.data.counterpartyLabels ?? {}) : { ...prev, ...(r.data.counterpartyLabels ?? {}) },
      );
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

  const suggestions = useMemo(
    () => (isUtxo(chain) ? commonInputSuggestions(items, address) : null),
    [chain, items, address],
  );

  const { projects, activeId, scratch } = useProjects();
  const labelsCtx = useMemo(() => {
    const working = projects.find((p) => p.id === activeId) ?? scratch;
    const mine: Record<string, DossierLabel[]> = {};
    for (const a of working?.addresses ?? []) if (a.chain === chain && a.labels.length) mine[a.address] = a.labels;
    const inGraph = new Set(
      (working?.flows ?? [])
        .filter((f) => f.chain === chain && f.txid)
        .map((f) => graphKey(f.txid, f.asset, f.from, f.to)),
    );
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

  const sanctionedTx = items.filter((t) =>
    t.counterparties.some((c) => cpLabels[c]?.some((l) => l.category === "sanction")),
  ).length;
  const inDir = (list: Transfer[]) => (dir === "all" ? list : list.filter((t) => t.direction === dir));
  const visible = inDir(items);
  const shown = loading ? [...visible, ...inDir(live)] : visible;
  const hiddenByDir = items.length - visible.length;
  const matchCount = match ? visible.filter((t) => isMatch(t, match)).length : 0;

  // Recherche d'un paiement : défilement jusqu'au premier paiement correspondant.
  const firstMatchRef = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    if (!loading && match && matchCount > 0)
      firstMatchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loading, match, matchCount]);
  const firstMatchIndex = match ? shown.findIndex((t) => isMatch(t, match)) : -1;

  // Plateformes repérées parmi les transactions affichées : le but du suivi, résumé en tête de liste.
  const platforms = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of visible) {
      const k = keyCounterparty(t, { ...labelsCtx, twins });
      if (k?.category === "plateforme") m.set(k.label, (m.get(k.label) ?? 0) + 1);
    }
    return [...m.entries()];
  }, [visible, labelsCtx, twins]);
  // Adresse de dépôt probable : la plupart de ses sorties partent vers une même plateforme
  // (les plateformes regroupent ainsi les fonds déposés par leurs clients).
  const deposit = useMemo(() => {
    if (selfIsPlatform) return null;
    const outs = items.filter((t) => t.direction === "out");
    const m = new Map<string, number>();
    for (const t of outs) {
      const k = keyCounterparty(t, { ...labelsCtx, twins });
      // Un envoi vers l'adresse de dépôt d'un autre client ne fait pas de celle-ci une adresse de dépôt.
      if (k?.category === "plateforme" && !/dépôt/i.test(k.label))
        m.set(platformName(k.label), (m.get(platformName(k.label)) ?? 0) + 1);
    }
    const [name, n] = [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    return name && n / outs.length >= 0.6 ? { name, n, total: outs.length } : null;
  }, [items, labelsCtx, twins, selfIsPlatform]);
  const listRef = useRef<HTMLUListElement | null>(null);

  return (
    <LabelsContext.Provider value={{ ...labelsCtx, twins }}>
      {sanctionedTx > 0 && (
        <div
          role="alert"
          className="rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm text-destructive"
        >
          <p className="font-bold">
            ⚠ {sanctionedTx} {pl(sanctionedTx, "transaction", "transactions")} avec une adresse sanctionnée
          </p>
          <p className="text-xs">Les contreparties concernées portent le badge « SANCTION » ci-dessous.</p>
        </div>
      )}
      {twins.size > 0 && (
        <div role="alert" className="rounded-lg border-2 border-probable bg-probable/10 p-3 text-sm">
          <p className="font-bold">
            ⚠ {twins.size} {pl(twins.size, "adresse", "adresses")}{" "}
            <Term id="sosie">{pl(twins.size, "sosie", "sosies")}</Term> de l&apos;adresse consultée
          </p>
          <p className="text-xs">
            Elles commencent et finissent comme l&apos;adresse consultée sans être identiques : signe classique
            d&apos;une tentative d&apos;empoisonnement d&apos;adresse. Comparez toujours l&apos;adresse en entier.
          </p>
        </div>
      )}
      {suggestions && suggestions.suggestions.length > 0 && <CommonInputCard s={suggestions} chain={chain} />}

      {match && !loading && (
        <div
          role="status"
          className={`fade-in rounded-lg border-[1.5px] p-3 text-sm ${matchCount ? "border-probable bg-probable/10" : "border-border bg-card"}`}
        >
          {matchCount > 0 ? (
            <p>
              <strong>
                {matchCount} {pl(matchCount, "paiement correspond", "paiements correspondent")}
              </strong>{" "}
              à {match.amount} {items[0]?.asset ?? ""} (écart toléré{" "}
              {TOLERANCES.find((t) => t.v === match.tolerance)?.label.toLowerCase()}) entre le{" "}
              {shiftDay(match.date, -1)} et le {shiftDay(match.date, 1)} :{" "}
              {pl(matchCount, "il est surligné", "ils sont surlignés")} ci-dessous.
            </p>
          ) : (
            <p>
              Aucun paiement proche de {match.amount} {asset === "native" ? NATIVE_ASSET[chain].symbol : asset} entre le{" "}
              {shiftDay(match.date, -1)} et le {shiftDay(match.date, 1)}
              {visible.length
                ? ` (${visible.length} ${pl(visible.length, "autre transaction affichée", "autres transactions affichées")})`
                : ""}
              . Élargissez l&apos;écart toléré, vérifiez la date ou l&apos;actif choisi.
            </p>
          )}
        </div>
      )}

      {!loading && deposit && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border-[1.5px] border-in/60 bg-in/10 p-3 text-sm sm:flex-row sm:items-center sm:gap-3"
        >
          <p className="min-w-0 sm:flex-1">
            <strong className="text-in">Adresse de dépôt probable chez {deposit.name}</strong>
            <span className="block text-xs text-foreground/80">
              {deposit.n} sortie{deposit.n > 1 ? "s" : ""} sur {deposit.total} vers {deposit.name} : {deposit.name} peut
              identifier son client.
            </span>
          </p>
          <Link
            href={`/requisition#plateforme:${deposit.name}:${addressRef(chain, address)}`}
            className={buttonVariants({
              size: "sm",
              className: "min-h-8 self-start rounded-full px-3 text-xs sm:self-auto",
            })}
          >
            Préparer la réquisition →
          </Link>
        </div>
      )}
      {!loading && !deposit && !selfIsPlatform && platforms.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border-[1.5px] border-in/60 bg-in/10 p-3 text-sm"
        >
          <p className="min-w-0 flex-1">
            <strong className="text-in">
              {pl(platforms.length, "Plateforme d'échange repérée", "Plateformes d'échange repérées")}
            </strong>{" "}
            : {platforms.map(([name, n]) => `${name} (${n} ${pl(n, "transaction", "transactions")})`).join(", ")}.
            Réquisition possible.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="min-h-8 rounded-full px-3 text-xs"
            onClick={() =>
              listRef.current
                ?.querySelector("[data-key=plateforme]")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
          >
            Voir
          </Button>
        </div>
      )}

      {shown.length > 0 && (
        <ul ref={listRef} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {shown.map((t, i) => {
            const hit = !!match && isMatch(t, match);
            return (
              <TransferCard
                key={`${t.txid}-${t.contract ?? ""}-${i}`}
                t={t}
                self={address}
                highlight={hit}
                rowRef={i === firstMatchIndex ? firstMatchRef : undefined}
              />
            );
          })}
        </ul>
      )}

      {!loading && dir !== "all" && items.length > 0 && visible.length === 0 && (
        <EmptyState
          icon={dir === "in" ? IconArrowIn : IconArrowOut}
          title={`Aucune transaction ${DIR_WORDS[dir][0]}`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={onAllDirections}>
                Tout afficher
              </Button>
              {!done && !error && (
                <Button variant="outline" size="sm" onClick={() => next(cursor)}>
                  Charger plus
                </Button>
              )}
            </div>
          }
        >
          {`Aucune parmi les ${items.length} ${pl(items.length, "transaction chargée", "transactions chargées")}.`}
        </EmptyState>
      )}
      {!loading && dir !== "all" && hiddenByDir > 0 && visible.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          {hiddenByDir} {pl(hiddenByDir, "autre transaction masquée", "autres transactions masquées")} par le filtre «{" "}
          {dir === "in" ? "Entrants" : "Sortants"} ».
        </p>
      )}
      {loading && <LoadingProgress progress={progress} count={live.length} first={items.length === 0} />}
      {!loading && items.length === 0 && !error && (
        <EmptyState
          icon={active ? IconFilter : IconList}
          title={active ? "Aucune transaction ne correspond" : "Aucune transaction"}
          action={
            active ? (
              <Button variant="outline" size="sm" onClick={onClear}>
                Effacer les filtres
              </Button>
            ) : (
              <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Nouvelle recherche
              </Link>
            )
          }
        >
          {active
            ? "Aucune transaction sur la période ou au-dessus du montant demandés. Élargissez les dates ou baissez le montant."
            : "La source ne connaît aucune transaction pour cet actif. Essayez un autre actif ci-dessus, ou vérifiez l'adresse et la blockchain."}
        </EmptyState>
      )}
      {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
      {error && (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => next(items.length === 0 ? null : cursor)}>
            Réessayer
          </Button>
        </Card>
      )}
      {!loading && !done && !error && items.length > 0 && (
        <Button variant="outline" className="w-full" onClick={() => next(cursor)}>
          {notice ? "Continuer" : "Charger plus"}
        </Button>
      )}
      {!loading && done && items.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">Fin de la liste.</p>
      )}
    </LabelsContext.Provider>
  );
}

interface Progress {
  page: number;
  maxPages: number;
  done: number;
  total: number;
  scannedItems?: number;
}

/** Progression visible pendant la lecture : « Lecture des transactions : 6 sur 15 », barre, squelette. */
function LoadingProgress({ progress, count, first }: { progress: Progress | null; count: number; first: boolean }) {
  const pct = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : null;
  let text = "Interrogation de la source…";
  if (progress && progress.total > 0)
    text = `Lecture des transactions : ${progress.done} sur ${progress.total}${progress.page > 1 ? ` · page ${progress.page} sur ${progress.maxPages} au plus` : ""}`;
  else if (progress && progress.page > 1)
    text = `Recherche dans l'historique : page ${Math.min(progress.page, progress.maxPages)} sur ${progress.maxPages} au plus${progress.scannedItems ? ` · ${progress.scannedItems} transactions parcourues` : ""}`;
  return (
    <div className="space-y-2" aria-busy="true">
      <div className="rounded-lg border border-border bg-card p-3">
        <p role="status" className="flex items-center justify-between gap-2 text-[13px] font-medium">
          <span>{text}</span>
          {count > 0 && (
            <span className="shrink-0 text-xs font-normal text-muted-foreground">
              {count} {pl(count, "affichée", "affichées")}
            </span>
          )}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          {pct !== null ? (
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          ) : (
            <div className="skeleton h-full w-full" />
          )}
        </div>
      </div>
      {first && count === 0 && <RowsSkeleton rows={3} />}
    </div>
  );
}

interface ListContext {
  public: Record<string, LabelBrief[]>;
  mine: Record<string, DossierLabel[]>;
  inGraph: Set<string>;
  twins: Map<string, string>;
}
const graphKey = (txid: string | null, asset: string | null, from: string, to: string) =>
  `${txid}|${asset ?? ""}|${from.toLowerCase()}|${to.toLowerCase()}`;
const LabelsContext = createContext<ListContext>({ public: {}, mine: {}, inGraph: new Set(), twins: new Map() });

/** Badges d'une contrepartie : étiquettes publiques (serveur) et étiquettes posées dans le dossier en cours. */
function AddressBadges({ a, skip }: { a: string; skip?: string }) {
  const ctx = useContext(LabelsContext);
  const publicLabels = ctx.public[a] ?? [];
  const mine = ctx.mine[a] ?? [];
  const all: { key: string; text: string; category: string; certainty: DossierLabel["certainty"]; title: string }[] =
    [];
  // Deux sources donnent souvent le même nom (« Binance 14 ») : un seul badge, les sources réunies dans l'infobulle.
  for (const l of [
    ...mine.map((l) => ({
      key: `d-${l.id}`,
      text: l.label,
      category: l.category,
      certainty: l.certainty,
      title: `Dossier — ${CERTAINTY_LABELS[l.certainty]}`,
    })),
    ...publicLabels.map((l, i) => ({
      key: `p-${i}`,
      text: l.label,
      category: l.category,
      certainty: l.certainty,
      title: `${l.source} — ${CERTAINTY_LABELS[l.certainty]}${l.provenanceVerified ? "" : " (provenance non vérifiée)"}`,
    })),
  ]) {
    if (skip && l.text.toLowerCase() === skip.toLowerCase()) continue; // déjà affiché en grand dans le bandeau de la carte
    const same = all.find((x) => x.category === l.category && x.text.toLowerCase() === l.text.toLowerCase());
    if (same) same.title += ` ; ${l.title}`;
    else all.push(l);
  }
  if (all.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-1 align-middle">
      {all.slice(0, 2).map((l) => (
        <Badge
          key={l.key}
          variant={l.category === "sanction" ? "danger" : l.certainty}
          title={l.title}
          className="max-w-48 truncate"
        >
          {l.category === "sanction" ? "SANCTION" : l.text}
        </Badge>
      ))}
      {all.length > 2 && (
        <Badge
          title={all
            .slice(2)
            .map((l) => l.text)
            .join(" ; ")}
        >
          +{all.length - 2}
        </Badge>
      )}
    </span>
  );
}

const DIR = {
  in: { label: "Entrant", variant: "in" as const },
  out: { label: "Sortant", variant: "out" as const },
  self: { label: "Vers soi-même", variant: "default" as const },
};

function AddressLink({ a, self, chain, skip }: { a: string | null; self: string; chain: Chain; skip?: string }) {
  if (!a) return <span className="text-muted-foreground">(sans adresse)</span>;
  if (a === self)
    return (
      <span className="mono font-semibold" title={a}>
        {short(a)} (cette adresse)
      </span>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <a
        className="mono text-primary underline-offset-2 hover:underline"
        href={`/adresse#${addressRef(chain, a)}`}
        title={a}
      >
        {short(a)}
      </a>
      <TwinBadge a={a} />
      <AddressBadges a={a} skip={skip} />
      <PisteMark chain={chain} address={a} />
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

/**
 * Ajoute la transaction au graphe du dossier ouvert (ou de la consultation libre), puis propose
 * aussitôt « Suivre la suite » (message en bas d'écran) quand les fonds peuvent être suivis.
 */
function GraphButton({ t, self, onFollow }: { t: Transfer; self: string; onFollow?: () => void }) {
  const { inGraph } = useContext(LabelsContext);
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const flows = transferToFlows(t, self);
  if (flows.length === 0) return null;
  // Une même transaction peut porter deux flux (entrée puis sortie d'un contrat) : chacun compte à part.
  if (flows.every((f) => inGraph.has(graphKey(f.txid, f.asset, f.from, f.to))))
    return (
      <a
        href="/graphe"
        className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold text-in"
        title="Déjà dans le graphe — ouvrir le graphe"
      >
        ✓ Graphe
      </a>
    );
  return (
    <Button
      size="sm"
      variant="outline"
      className="min-h-8 rounded-full px-2 text-xs sm:px-2.5"
      disabled={state === "busy"}
      title="Ajouter cette transaction au graphe des flux"
      onClick={async () => {
        setState("busy");
        try {
          await addFlows(flows);
          setState("idle");
          toast({
            message: onFollow
              ? "Ajoutée au graphe. Suivre l'argent à l'étape suivante ?"
              : "Transaction ajoutée au graphe.",
            tone: "success",
            action: onFollow
              ? { label: "Suivre la suite", onClick: onFollow }
              : { label: "Voir le graphe", onClick: () => router.push("/graphe") },
          });
        } catch {
          setState("error");
          toast({ message: "Ajout au graphe impossible : stockage du téléphone indisponible.", tone: "danger" });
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

/** Contreparties à mettre en évidence : c'est là que le suivi aboutit (plateforme à requérir) ou se brouille. */
const KEY_ORDER = ["sanction", "plateforme", "melangeur", "pont", "echange"] as const;
type KeyCategory = (typeof KEY_ORDER)[number];
const KEY_TEXT: Record<KeyCategory, { title: string; help: string; tone: string }> = {
  sanction: {
    title: "Adresse sanctionnée",
    help: "Toute opération avec elle peut relever d'un régime de sanctions.",
    tone: "border-destructive/50 bg-destructive/10 text-destructive",
  },
  plateforme: {
    title: "Plateforme d'échange",
    help: "Elle connaît son client : réquisition possible.",
    tone: "border-in/50 bg-in/10 text-in",
  },
  melangeur: {
    title: "Mélangeur",
    help: "Les fonds y sont mêlés à d'autres : la piste se brouille ici.",
    tone: "border-probable/50 bg-probable/10 text-probable",
  },
  pont: {
    title: "Pont vers une autre blockchain",
    help: "Les fonds continuent sur un autre réseau.",
    tone: "border-probable/50 bg-probable/10 text-probable",
  },
  echange: {
    title: "Échange décentralisé",
    help: "L'actif change de nature ; aucune identité à requérir ici.",
    tone: "border-probable/50 bg-probable/10 text-probable",
  },
};

function keyCounterparty(
  t: Transfer,
  ctx: ListContext,
): { address: string; category: KeyCategory; label: string } | null {
  let best: { address: string; category: KeyCategory; label: string } | null = null;
  for (const a of t.counterparties) {
    for (const l of [...(ctx.mine[a] ?? []), ...(ctx.public[a] ?? [])]) {
      const i = KEY_ORDER.indexOf(l.category as KeyCategory);
      if (i >= 0 && (!best || i < KEY_ORDER.indexOf(best.category)))
        best = { address: a, category: KEY_ORDER[i], label: l.label };
    }
  }
  return best;
}

function KeyBanner({ k, t, self }: { k: NonNullable<ReturnType<typeof keyCounterparty>>; t: Transfer; self: string }) {
  const txt = KEY_TEXT[k.category];
  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border px-3 py-2 text-[13px] sm:flex-row sm:items-center sm:gap-3 ${txt.tone}`}
    >
      <p className="min-w-0 sm:flex-1">
        <span className="font-semibold">
          {txt.title} : {k.category === "sanction" ? k.label : <span className="text-foreground">{k.label}</span>}
        </span>
        <span className="block text-xs text-foreground/80">{txt.help}</span>
      </p>
      {k.category === "plateforme" && (
        <Link
          href={`/requisition#plateforme:${platformName(k.label)}:${addressRef(t.chain, /dépôt/i.test(k.label) ? k.address : self)}`}
          className={buttonVariants({
            size: "sm",
            className: "min-h-8 self-start rounded-full px-3 text-xs sm:self-auto",
          })}
        >
          Préparer la réquisition →
        </Link>
      )}
    </div>
  );
}

const STRIPE = { in: "border-l-in", out: "border-l-out", self: "border-l-border" } as const;

function TransferCard({
  t,
  self,
  highlight,
  rowRef,
}: {
  t: Transfer;
  self: string;
  highlight?: boolean;
  rowRef?: RefObject<HTMLLIElement | null>;
}) {
  const d = DIR[t.direction];
  const [follow, setFollow] = useState<false | "open" | "auto">(false);
  const trace = arrivalFor(t, self);
  const Arrow = t.direction === "in" ? IconArrowIn : IconArrowOut;
  const ownRef = useRef<HTMLLIElement | null>(null);
  const key = keyCounterparty(t, useContext(LabelsContext));
  const startFollow = (auto = false) => {
    setFollow(auto ? "auto" : "open");
    setTimeout(() => ownRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  };
  // Ordinateur : trois lignes (montant et date ; contrepartie et heure de Paris ; txid et actions).
  // Téléphone : date et heures sur une ligne sous la contrepartie, actions à droite du txid (numéro de bloc masqué).
  return (
    <li
      ref={(el) => {
        ownRef.current = el;
        if (rowRef) rowRef.current = el;
      }}
      data-key={key?.category}
      className={`fade-in grid grid-cols-[1.75rem_minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-l-4 px-3.5 py-2.5 text-sm sm:px-4 ${STRIPE[t.direction]} ${highlight ? "match-flash bg-probable/10 outline-2 -outline-offset-2 outline-probable" : ""}`}
    >
      <span
        className={`col-start-1 row-span-4 row-start-1 mt-0.5 flex size-7 items-center justify-center self-start rounded-full ${t.direction === "in" ? "bg-in/12 text-in" : t.direction === "out" ? "bg-out/12 text-out" : "bg-muted text-muted-foreground"}`}
        title={d.label}
        aria-label={d.label}
        role="img"
      >
        <Arrow width={15} height={15} strokeWidth={2.2} />
      </span>

      <div className="col-span-2 col-start-2 row-start-1 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:col-span-1">
        <span className={t.direction === "in" ? "text-in" : t.direction === "out" ? "text-out" : ""}>
          <span className="sr-only">{d.label} : </span>
          <Amount
            raw={t.raw}
            decimals={t.decimals}
            asset={t.asset}
            chain={t.chain}
            contract={t.contract}
            sign={t.direction === "out" ? "−" : "+"}
            className="max-w-full"
          />
        </span>
        <EurValue
          chain={t.chain}
          contract={t.contract}
          raw={t.raw}
          decimals={t.decimals}
          date={t.time?.slice(0, 10) ?? null}
          className="text-xs"
        />
        {t.status === "failed" && <Badge variant="danger">Échouée</Badge>}
        {t.status === "pending" && <Badge>Non confirmée</Badge>}
        {highlight && <Badge variant="probable">Paiement recherché ?</Badge>}
      </div>

      <time
        className="mono col-span-2 col-start-2 row-start-3 text-[11px] leading-snug text-muted-foreground sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:text-right"
        dateTime={t.time ?? undefined}
      >
        {t.time ? (
          <>
            <span className="font-medium text-foreground">{t.time.slice(0, 10)}</span> · {t.time.slice(11, 16)} UTC
            <span className="sm:hidden"> · </span>
            <span className="sm:block" title="Heure de Paris">
              {paris(t.time).replace(" heure de Paris", " Paris")}
            </span>
          </>
        ) : (
          "—"
        )}
      </time>

      <div className="col-span-2 col-start-2 row-start-2 min-w-0 space-y-0.5 text-[13px] sm:col-span-1">
        {t.counterparties.length > 0 && (
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="eyebrow">{t.direction === "out" ? "Vers" : "Depuis"}</span>
            {t.counterparties.slice(0, 3).map((c) => (
              <AddressLink
                key={c}
                a={c}
                self={self}
                chain={t.chain}
                skip={key?.address === c ? key.label : undefined}
              />
            ))}
            {t.counterparties.length > 3 && (
              <span className="text-xs text-muted-foreground">+ {t.counterparties.length - 3}</span>
            )}
          </p>
        )}
        {t.note && <p className="font-medium text-probable">{t.note}</p>}
      </div>

      <div className="col-start-2 row-start-4 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 self-center text-[11px] text-muted-foreground sm:row-start-3">
        <a
          className="mono inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground"
          href={t.explorerUrl}
          target="_blank"
          rel="noreferrer noopener"
          title={t.txid}
        >
          <Term id="txid">txid</Term> <span className="sm:hidden">{short(t.txid, 4)}</span>
          <span className="hidden sm:inline">{short(t.txid, 6)}</span>
          <IconExternal width={12} height={12} />
        </a>
        {t.blockHeight !== null && (
          <span className="mono hidden sm:inline">
            <Term id="bloc">bloc</Term> {t.blockHeight}
          </span>
        )}
      </div>

      <div className="col-start-3 row-start-4 flex justify-end gap-1 self-center sm:row-start-3 sm:gap-1.5">
        <GraphButton t={t} self={self} onFollow={trace && !follow ? () => startFollow(true) : undefined} />
        {trace && !follow && (
          <Button
            size="sm"
            variant="outline"
            className="min-h-8 gap-1 rounded-full px-2 text-xs sm:gap-1.5 sm:px-2.5"
            title={
              t.direction === "in"
                ? "Suivre ces fonds après leur arrivée sur cette adresse"
                : "Suivre ces fonds chez le destinataire"
            }
            onClick={() => startFollow()}
          >
            <IconRoute width={14} height={14} strokeWidth={2} />
            Suivre
          </Button>
        )}
      </div>

      {key && (
        <div className="col-span-2 col-start-2 row-start-5 min-w-0 pt-1">
          <KeyBanner k={key} t={t} self={self} />
        </div>
      )}
      {t.btc && (
        <div className="col-span-2 col-start-2 row-start-6 min-w-0">
          <BtcDetails btc={t.btc} self={self} chain={t.chain} />
        </div>
      )}
      {trace && follow && (
        <div className="col-span-3 col-start-1 row-start-7 mt-1">
          <TraceRunner
            start={trace.start}
            before={trace.before}
            defaultOpen
            autoStart={follow === "auto"}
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
        {btc.inputs.length} entrée{btc.inputs.length > 1 ? "s" : ""} → {btc.outputs.length} sortie
        {btc.outputs.length > 1 ? "s" : ""}
        {coinJoinInfo(btc) && (
          <span className="ml-1.5 rounded bg-probable/15 px-1.5 py-0.5 font-medium text-probable no-underline">
            CoinJoin probable
          </span>
        )}
      </summary>
      <p className="px-2.5 text-muted-foreground">
        <Term id="entrees-sorties">Entrées et sorties</Term> · <Term id="frais">frais</Term> ·{" "}
        <Term id="monnaie-rendue">monnaie rendue</Term>
      </p>
      <div className="space-y-3 px-2.5 pt-2 pb-2.5">
        <IoList title="Entrées" ios={btc.inputs} self={self} chain={chain} />
        <IoList title="Sorties" ios={btc.outputs} self={self} chain={chain} />
        <p>
          <Term id="frais">Frais</Term> : <span className="mono">{amount(btc.fee, 8, NATIVE_ASSET[chain].symbol)}</span>
        </p>
        <p className="text-muted-foreground">
          Le montant affiché est la variation nette de l&apos;adresse consultée (frais inclus pour une sortie).
        </p>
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
        Ces adresses ont signé une transaction avec l&apos;adresse consultée (heuristique des entrées communes). Elles
        sont probablement contrôlées par la même entité, sans certitude (portefeuilles partagés, CoinJoin, services).
        Aucun regroupement n&apos;est appliqué. Calcul limité aux transactions chargées ci-dessous.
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
      {s.suggestions.length > 20 && (
        <p className="mt-1 text-xs text-muted-foreground">+ {s.suggestions.length - 20} autres</p>
      )}
      {s.excludedCoinJoinTxids.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {s.excludedCoinJoinTxids.length} {pl(s.excludedCoinJoinTxids.length, "transaction", "transactions")} de type{" "}
          <Term id="coinjoin">CoinJoin</Term> {pl(s.excludedCoinJoinTxids.length, "écartée", "écartées")} du calcul.
        </p>
      )}
    </Card>
  );
}
