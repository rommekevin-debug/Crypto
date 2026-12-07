"use client";

import { ChainIcon, ChainName } from "@/components/ui/crypto-icon";
import { useState } from "react";
import { useProjects } from "@/components/dossiers/use-projects";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { fieldClass } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { IconEye } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { addressRef, detectAddress } from "@/lib/chains/detect";
import { CHAIN_LABELS } from "@/lib/chains/types";
import type { Project, ProjectAddress } from "@/lib/local/model";
import { clearWatchAlert, getActiveProject, getScratch, setActive, setWatch } from "@/lib/local/store";
import { CATEGORY_LABELS, short, utcParis } from "@/lib/ui/format";
import { checkWatched } from "@/lib/watch/check";

const projectName = (p: Project) => (p.kind === "dossier" ? `Dossier ${p.procedureNumber}${p.title ? ` — ${p.title}` : ""}` : "Consultation libre");

/** Vue d'ensemble des adresses surveillées : celles du dossier ouvert (actions possibles) et celles des autres dossiers. */
export function WatchCenter() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  const current = projects.find((p) => p.id === activeId) ?? scratch;
  const others = [...projects, ...(scratch ? [scratch] : [])].filter((p) => p.id !== current?.id && p.addresses.some((a) => a.watch));
  if (!ready) return <p className="text-sm text-muted-foreground">Chargement…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  const watched = current?.addresses.filter((a) => a.watch) ?? [];
  const alerts = watched.filter((a) => a.watch?.alert).length;
  const elsewhere = others.reduce((n, p) => n + p.addresses.filter((a) => a.watch).length, 0);

  return (
    <div className="space-y-5">
      {/* Compteurs seulement quand il y a quelque chose à compter : une page vide commence par le champ d'ajout. */}
      {watched.length + elsewhere > 0 && (
        <ul className="grid grid-cols-3 gap-2" aria-label="Résumé">
          <Stat value={watched.length} label={watched.length > 1 ? "surveillées dans ce dossier" : "surveillée dans ce dossier"} />
          <Stat value={alerts} label={alerts > 1 ? "mouvements à lire" : "mouvement à lire"} tone={alerts ? "var(--probable)" : undefined} />
          <Stat value={elsewhere} label="dans d'autres dossiers" />
        </ul>
      )}

      <Card className="space-y-3">
        <CardTitle className="mb-0">{current ? projectName(current) : "Consultation libre"}</CardTitle>
        <AddWatch />
        {watched.length === 0 ? (
          <EmptyState icon={IconEye} tone="var(--probable)" title="Aucune adresse surveillée" className="py-5">
            Collez une adresse ci-dessus, ou touchez « Surveiller cette adresse » sur une fiche d&apos;adresse : utile pour un portefeuille
            d&apos;escroc encore approvisionné, ou des fonds immobiles qui pourraient partir.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {watched
              .slice()
              .sort((a, b) => Number(!!b.watch?.alert) - Number(!!a.watch?.alert))
              .map((a) => (
                <WatchRow key={`${a.chain}:${a.address}`} project={current!} a={a} />
              ))}
          </ul>
        )}
      </Card>

      {others.map((p) => (
        <Card key={p.id} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">{projectName(p)}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => void setActive(p.kind === "dossier" ? p.id : null)}>
              Ouvrir ce dossier
            </Button>
          </div>
          <ul className="space-y-1 text-sm">
            {p.addresses
              .filter((a) => a.watch)
              .map((a) => (
                <li key={`${a.chain}:${a.address}`} className="flex flex-wrap items-center gap-2">
                  <span className="mono">{short(a.address)}</span>
                  <ChainName chain={a.chain} size={14} className="text-xs text-muted-foreground" />
                  {a.watch?.alert && <Badge variant="probable">Mouvement</Badge>}
                </li>
              ))}
          </ul>
          <p className="text-xs text-muted-foreground">Le contrôle automatique porte sur le dossier ouvert : ouvrez celui-ci pour le contrôler.</p>
        </Card>
      ))}

      <p className="text-xs text-muted-foreground">Application fermée = aucun contrôle. Chaque contrôle est inscrit au journal du dossier.</p>
    </div>
  );
}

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

function WatchRow({ project, a }: { project: Project; a: ProjectAddress }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const label = a.labels[0];
  return (
    <li className={`space-y-1.5 p-3 text-sm ${a.watch?.alert ? "bg-probable/10" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <a href={`/adresse#${addressRef(a.chain, a.address)}`} className="mono font-medium text-primary">
          {short(a.address, 10)}
        </a>
        <Badge>
          <ChainIcon chain={a.chain} size={14} />
          {CHAIN_LABELS[a.chain]}
        </Badge>
        {label && (
          <span className="text-xs">
            {CATEGORY_LABELS[label.category] ?? label.category} · {label.label}
          </span>
        )}
      </div>
      {a.watch?.alert ? (
        <p className="font-medium text-probable">Mouvement détecté : {a.watch.alert}</p>
      ) : (
        <p className="text-xs text-muted-foreground">Aucun mouvement depuis le dernier contrôle.</p>
      )}
      <p className="text-[11px] text-muted-foreground">
        Surveillée depuis le {utcParis(a.watch?.since ?? null)} · dernier contrôle : {a.watch?.checkedAt ? utcParis(a.watch.checkedAt) : "jamais"}
      </p>
      {a.note && <p className="text-xs italic text-muted-foreground">{a.note}</p>}
      <div className="flex flex-wrap gap-2 pt-0.5">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const r = await checkWatched(project.id, a);
            setMsg(r.ok ? (r.change ? `Changement : ${r.change}` : "Rien n'a bougé.") : r.error);
            setBusy(false);
          }}
        >
          {busy ? "Contrôle…" : "Contrôler"}
        </Button>
        {a.watch?.alert && (
          <Button size="sm" variant="outline" onClick={() => void clearWatchAlert(project.id, a.chain, a.address)}>
            J&apos;ai pris connaissance
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => void setWatch(a.chain, a.address, false)}>
          Ne plus surveiller
        </Button>
      </div>
      {msg && (
        <p role="status" className="text-xs">
          {msg}
        </p>
      )}
    </li>
  );
}

/** Ajout direct d'une adresse : l'état de référence est relevé tout de suite par une première consultation. */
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
        setState({ busy: false, msg: r.ok ? `Adresse ${CHAIN_LABELS[d.chain]} ajoutée : état de référence relevé.` : `Ajoutée, mais premier contrôle impossible : ${r.error}`, err: !r.ok });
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
