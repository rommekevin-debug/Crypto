"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import { useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { Button } from "@/components/ui/button";
import { Card, CardHead } from "@/components/ui/card";
import { fieldClass } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { IconEye, IconList } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { addressRef, detectAddress } from "@/lib/chains/detect";
import { CHAIN_LABELS } from "@/lib/chains/types";
import type { Project, ProjectAddress } from "@/lib/local/model";
import {
  clearWatchAlert,
  getActiveProject,
  getScratch,
  restoreWatch,
  setActive,
  setWatch,
  stopWatch,
} from "@/lib/local/store";
import { CATEGORY_LABELS, short, utcParis } from "@/lib/ui/format";
import { checkWatched } from "@/lib/watch/check";

const projectName = (p: Project) =>
  p.kind === "dossier" ? `Dossier ${p.procedureNumber}${p.title ? ` — ${p.title}` : ""}` : "Consultation libre";

type Entry = { p: Project; a: ProjectAddress; open: boolean };

/**
 * Tableau de bord de la surveillance : toutes les adresses surveillées, tous dossiers confondus, avec pour chacune
 * son état et deux actions directes (consulter la fiche, supprimer la surveillance).
 */
export function WatchCenter() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  if (!ready) return <p className="text-sm text-muted-foreground">Chargement…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  const current = projects.find((p) => p.id === activeId) ?? scratch;
  const entries: Entry[] = [...projects, ...(scratch ? [scratch] : [])]
    .flatMap((p) => p.addresses.filter((a) => a.watch).map((a) => ({ p, a, open: p.id === current?.id })))
    .sort(
      (x, y) =>
        Number(!!y.a.watch?.alert) - Number(!!x.a.watch?.alert) ||
        Number(y.open) - Number(x.open) ||
        (y.a.watch?.since ?? "").localeCompare(x.a.watch?.since ?? ""),
    );
  const alerts = entries.filter((e) => e.a.watch?.alert).length;
  const dossiers = new Set(entries.map((e) => e.p.id)).size;

  return (
    <div className="space-y-5">
      {entries.length > 0 && (
        <ul className="grid grid-cols-3 gap-2" aria-label="Résumé">
          <Stat value={entries.length} label={entries.length > 1 ? "adresses surveillées" : "adresse surveillée"} />
          <Stat
            value={alerts}
            label={alerts > 1 ? "mouvements à lire" : "mouvement à lire"}
            tone={alerts ? "var(--probable)" : undefined}
          />
          <Stat value={dossiers} label={dossiers > 1 ? "dossiers concernés" : "dossier concerné"} />
        </ul>
      )}

      <Card>
        <CardHead
          icon={IconEye}
          tone="var(--probable)"
          eyebrow={current ? projectName(current) : "Consultation libre"}
          title="Surveiller une adresse"
        />
        <AddWatch />
      </Card>

      {entries.length === 0 ? (
        <EmptyState icon={IconEye} tone="var(--probable)" title="Aucune adresse surveillée" className="py-5">
          Collez une adresse ci-dessus, ou touchez « Surveiller cette adresse » sur une fiche d&apos;adresse : utile
          pour un portefeuille d&apos;escroc encore approvisionné, ou des fonds immobiles qui pourraient partir.
        </EmptyState>
      ) : (
        <Card className="p-0 sm:p-0">
          <CardHead icon={IconList} tone="var(--etabli)" title="Tableau de bord" className="mb-0 p-4 sm:p-5" />
          {/* Téléphone : une carte par adresse. */}
          <ul className="divide-y divide-border border-t border-border sm:hidden">
            {entries.map((e) => (
              <li
                key={`${e.p.id}:${e.a.chain}:${e.a.address}`}
                className={cn("space-y-2 p-4", e.a.watch?.alert && "bg-probable/10")}
              >
                <AddressCell e={e} />
                <StateCell e={e} />
                <p className="text-xs text-muted-foreground">Dernier contrôle : {checked(e.a)}</p>
                <Actions e={e} />
              </li>
            ))}
          </ul>
          {/* Écran plus large : un tableau. */}
          <div className="hidden overflow-x-auto border-t border-border sm:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Adresses surveillées, tous dossiers confondus</caption>
              <thead className="eyebrow">
                <tr className="border-b border-border">
                  <th scope="col" className="px-4 py-2.5 font-normal sm:pl-5">
                    Adresse
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-normal">
                    État
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-normal">
                    Dernier contrôle
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-normal sm:pr-5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((e) => (
                  <tr
                    key={`${e.p.id}:${e.a.chain}:${e.a.address}`}
                    className={cn("align-top", e.a.watch?.alert && "bg-probable/10")}
                  >
                    <td className="px-4 py-3 sm:pl-5">
                      <AddressCell e={e} />
                    </td>
                    <td className="px-3 py-3">
                      <StateCell e={e} />
                    </td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-muted-foreground">{checked(e.a)}</td>
                    <td className="px-4 py-3 sm:pr-5">
                      <Actions e={e} className="justify-end" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">Chaque contrôle est inscrit au journal du dossier.</p>
    </div>
  );
}

const sheetHref = (a: ProjectAddress) => `/adresse#${addressRef(a.chain, a.address)}`;
const checked = (a: ProjectAddress) => (a.watch?.checkedAt ? utcParis(a.watch.checkedAt) : "jamais");

function Stat({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <li className="rounded-xl border border-border bg-card p-3" style={tone ? { borderColor: tone } : undefined}>
      <span className="block text-2xl font-bold tracking-tight" style={tone ? { color: tone } : undefined}>
        {value}
      </span>
      <span className="block text-[11px] leading-snug text-muted-foreground">{label}</span>
    </li>
  );
}

/** Adresse, réseau, étiquette éventuelle et dossier d'appartenance. */
function AddressCell({ e }: { e: Entry }) {
  const label = e.a.labels[0];
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="flex items-center gap-2">
        <ChainIcon chain={e.a.chain} size={18} />
        <span className="mono font-medium" title={e.a.address}>
          {short(e.a.address, 8)}
        </span>
        <span className="sr-only">{CHAIN_LABELS[e.a.chain]}</span>
      </p>
      {label && (
        <p className="text-xs">
          {CATEGORY_LABELS[label.category] ?? label.category} · {label.label}
        </p>
      )}
      <p className="truncate text-xs text-muted-foreground">
        {projectName(e.p)}
        {e.open && " · ouvert"}
      </p>
    </div>
  );
}

function StateCell({ e }: { e: Entry }) {
  const w = e.a.watch;
  if (w?.alert)
    return (
      <div className="space-y-1">
        <p className="font-medium text-probable">Mouvement : {w.alert}</p>
        <button
          type="button"
          className="min-h-9 text-xs font-medium text-primary underline underline-offset-2"
          onClick={() => void clearWatchAlert(e.p.id, e.a.chain, e.a.address)}
        >
          J&apos;ai pris connaissance
        </button>
      </div>
    );
  return <p className="text-xs text-muted-foreground">{w?.checkedAt ? "Rien n'a bougé" : "Pas encore contrôlée"}</p>;
}

/** Consulter la fiche (dans le dossier de l'adresse, pour que la consultation y soit journalisée) ou supprimer la surveillance. */
function Actions({ e, className }: { e: Entry; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          if (!e.open) await setActive(e.p.kind === "dossier" ? e.p.id : null);
          // Chargement complet volontaire : la fiche relit la référence après « # ».
          window.location.assign(sheetHref(e.a));
        }}
      >
        Consulter
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={busy}
        aria-label={`Supprimer la surveillance de ${short(e.a.address, 8)}`}
        onClick={async () => {
          setBusy(true);
          const was = await stopWatch(e.p.id, e.a.chain, e.a.address);
          setBusy(false);
          if (was)
            toast({
              message: "Surveillance supprimée.",
              action: { label: "Annuler", onClick: () => void restoreWatch(e.p.id, e.a.chain, e.a.address, was) },
            });
        }}
      >
        Supprimer
      </Button>
    </div>
  );
}

/** Ajout direct d'une adresse au dossier ouvert : l'état de référence est relevé tout de suite par une première consultation. */
function AddWatch() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<{ busy: boolean; msg: string | null; err?: boolean }>({ busy: false, msg: null });
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!value.trim()) return setState({ busy: false, msg: "Collez d'abord l'adresse à surveiller.", err: true });
        const d = detectAddress(value);
        if (!d.ok) return setState({ busy: false, msg: d.error, err: true });
        setState({ busy: true, msg: null });
        await setWatch(d.chain, d.address, true);
        const p = (await getActiveProject()) ?? (await getScratch());
        const a = p?.addresses.find((x) => x.chain === d.chain && x.address === d.address);
        const r = p && a ? await checkWatched(p.id, a) : { ok: false as const, error: "Dossier introuvable." };
        setValue("");
        setState({
          busy: false,
          msg: r.ok
            ? `Adresse ${CHAIN_LABELS[d.chain]} ajoutée : état de référence relevé.`
            : `Ajoutée, mais premier contrôle impossible : ${r.error}`,
          err: !r.ok,
        });
      }}
    >
      <label className="sr-only" htmlFor="watch-add">
        Adresse à surveiller
      </label>
      <input
        id="watch-add"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Adresse à surveiller (bc1…, 0x…, T…)"
        autoComplete="off"
        spellCheck={false}
        className={cn(fieldClass, "mono flex-1 text-sm")}
      />
      <Button type="submit" variant="accent" disabled={state.busy}>
        {state.busy ? "Ajout…" : "Surveiller"}
      </Button>
      {state.msg && (
        <p role="status" className={cn("text-xs sm:basis-full", state.err && "text-destructive")}>
          {state.msg}
        </p>
      )}
    </form>
  );
}
