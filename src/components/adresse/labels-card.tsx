"use client";

import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHead } from "@/components/ui/card";
import { IconTag } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/components/dossiers/use-projects";
import { Term } from "@/components/help/term";
import type { Chain } from "@/lib/chains/types";
import type { KnownLabel } from "@/lib/labels/lookup";
import type { DossierLabel } from "@/lib/local/model";
import { addAddressLabel, removeAddressLabel } from "@/lib/local/store";
import type { ProviderTag } from "@/lib/providers/types";
import { CATEGORY_LABELS, CERTAINTY_HELP, CERTAINTY_LABELS, type CertaintyKey, platformName, utcParis } from "@/lib/ui/format";
import { addressRef } from "@/lib/chains/detect";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";

/** Alerte forte : l'adresse figure sur une liste de sanctions. */
export function SanctionAlert({ labels }: { labels: KnownLabel[] }) {
  const s = labels.filter((l) => l.category === "sanction");
  if (s.length === 0) return null;
  return (
    <div role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-destructive shadow-[inset_3px_0_0] shadow-destructive">
      <p className="text-base font-bold tracking-wide">
        ⚠ ADRESSE SANCTIONNÉE <Term id="ofac" icon />
      </p>
      <ul className="mt-1 space-y-1 text-sm">
        {s.map((l) => (
          <li key={`${l.source}-${l.label}`}>
            <strong>{l.label}</strong>
            <span className="block text-xs">
              {l.source}
              {l.sourceRef ? ` — ${l.sourceRef}` : ""}
              {l.publishedAt ? ` — liste publiée le ${l.publishedAt}` : ""}
              {!l.provenanceVerified && " — provenance non vérifiée"}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs">
        Toute opération avec cette adresse peut relever d&apos;un régime de sanctions.
      </p>
    </div>
  );
}

const frDate = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d);

/** Ce que la plateforme peut dire, selon la nature de l'adresse (une phrase). */
function platformHint(l: KnownLabel): string {
  if (!l.provenanceVerified) return "Attribution à confirmer par réquisition.";
  if (/dépôt/.test(l.label)) return "Elle sait à quel client cette adresse appartient.";
  return "Elle peut identifier les clients liés à ces fonds.";
}

/**
 * Encadré fort : l'adresse appartient à une plateforme (but de l'enquête : on peut la requérir).
 * Une seule ligne d'explication et la source, pour ne pas surcharger la fiche.
 */
export function PlatformAlert({ chain, address, labels }: { chain: Chain; address: string; labels: KnownLabel[] }) {
  const p = labels.filter((l) => l.category === "plateforme");
  if (p.length === 0) return null;
  const main = p[0];
  const name = platformName(main.label);
  return (
    <div role="status" className="rounded-xl border border-in/50 bg-in/10 p-4 shadow-[inset_3px_0_0] shadow-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-base font-bold text-in">{main.label}</p>
          <p className="text-sm">{platformHint(main)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {main.provenanceVerified ? `Liste officielle ${name}${main.publishedAt ? ` du ${frDate(main.publishedAt)}` : ""}` : `${main.source} (${CERTAINTY_LABELS[main.certainty].toLowerCase()})`}
            {p.length > 1 && ` · ${p.length - 1} autre${p.length > 2 ? "s" : ""} source${p.length > 2 ? "s" : ""} plus bas`}
          </p>
        </div>
        <Link href={`/requisition#plateforme:${name}:${addressRef(chain, address)}`} className={cn(buttonVariants({ size: "sm" }), "shrink-0 self-start sm:self-center")}>
          Préparer la réquisition →
        </Link>
      </div>
    </div>
  );
}

type Prefill = { label: string; category: DossierLabel["category"]; fromSource: string | null } | null;

export function LabelsCard({
  chain,
  address,
  labels,
  providerTags,
  platformsUnavailable,
}: {
  chain: Chain;
  address: string;
  labels: KnownLabel[];
  providerTags: ProviderTag[];
  platformsUnavailable: boolean;
}) {
  const [prefill, setPrefill] = useState<Prefill>(null);
  const [formKey, setFormKey] = useState(0);
  const take = (p: NonNullable<Prefill>) => {
    setPrefill(p);
    setFormKey((k) => k + 1);
  };
  return (
    <Card>
      <CardHead icon={IconTag} tone="var(--probable)" eyebrow="Attribution" title={<Term id="etiquette">Étiquettes</Term>} />
      <DossierLabels chain={chain} address={address} />
      <h3 className="mt-5 mb-2 text-[13px] font-medium text-muted-foreground">Sources publiques</h3>
      {labels.length === 0 && providerTags.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Aucune étiquette publique connue{platformsUnavailable ? "." : " (listes officielles Binance, OKX, KuCoin consultées)."}
        </p>
      )}
      {platformsUnavailable && <p className="mb-2 text-sm text-probable">Listes officielles des plateformes injoignables : réessayez plus tard.</p>}
      <ul className="space-y-3">
        {labels.map((l) => (
          <li key={`${l.source}-${l.label}`} className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={l.category === "sanction" ? "danger" : "default"}>{CATEGORY_LABELS[l.category] ?? l.category}</Badge>
              <strong className="break-words">{l.label}</strong>
              <Badge variant={l.certainty} title={CERTAINTY_HELP[l.certainty]}>
                {CERTAINTY_LABELS[l.certainty]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Source :{" "}
              <a className="underline" href={l.sourceUrl} target="_blank" rel="noreferrer noopener">
                {l.source}
              </a>
              {l.sourceRef ? ` (${l.sourceRef})` : ""}
              {l.licence.startsWith("Publication officielle")
                ? ` — liste du ${frDate(l.publishedAt) ?? "—"}`
                : ` — licence ${l.licence} — importée le ${utcParis(l.importedAt)}${l.publishedAt ? ` — données de ${l.publishedAt}` : ""}`}
            </p>
            {!l.provenanceVerified && <p className="text-xs text-probable">Provenance non vérifiée : {l.note}</p>}
            {l.category !== "sanction" && (
              <Button
                size="sm"
                variant="outline"
                className="mt-1"
                onClick={() => take({ label: l.label, category: l.category, fromSource: `${l.source}${l.sourceRef ? ` (${l.sourceRef})` : ""}` })}
              >
                Reprendre dans le dossier…
              </Button>
            )}
          </li>
        ))}
        {providerTags.map((t) => (
          <li key={`p-${t.label}`} className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="break-words">{t.label}</strong>
              <Badge variant="probable" title={CERTAINTY_HELP.probable}>
                {CERTAINTY_LABELS.probable}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">Source : {t.source}</p>
            <Button size="sm" variant="outline" className="mt-1" onClick={() => take({ label: t.label, category: "autre", fromSource: t.source })}>
              Reprendre dans le dossier…
            </Button>
          </li>
        ))}
      </ul>
      <AddLabelForm key={formKey} chain={chain} address={address} prefill={prefill} open={formKey > 0} />
    </Card>
  );
}

function DossierLabels({ chain, address }: { chain: Chain; address: string }) {
  const { ready, projects, activeId, scratch } = useProjects();
  if (!ready) return null;
  const working = projects.find((p) => p.id === activeId) ?? scratch;
  const labels = working?.addresses.find((a) => a.chain === chain && a.address === address)?.labels ?? [];
  const where = working?.kind === "dossier" ? `le dossier ${working.procedureNumber}` : "la consultation libre";
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-medium text-muted-foreground">Dans {where}</h3>
      {labels.length === 0 && <p className="text-sm text-muted-foreground">Aucune étiquette posée.</p>}
      <ul className="space-y-2">
        {labels.map((l) => (
          <li key={l.id} className="rounded-lg bg-muted/60 p-2.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={l.category === "sanction" ? "danger" : "default"}>{CATEGORY_LABELS[l.category] ?? l.category}</Badge>
              <strong className="break-words">{l.label}</strong>
              <Badge variant={l.certainty} title={CERTAINTY_HELP[l.certainty]}>
                {CERTAINTY_LABELS[l.certainty]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Posée le {utcParis(l.at)}
              {l.basis ? ` — fondement : ${l.basis}` : ""}
              {l.fromSource ? ` — reprise de : ${l.fromSource}` : ""}
            </p>
            {working && (
              <button className="mt-1 text-xs text-destructive underline" onClick={() => void removeAddressLabel(working.id, chain, address, l.id)}>
                Retirer
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const CATEGORY_CHOICES: DossierLabel["category"][] = ["plateforme", "suspect", "victime", "arnaque", "melangeur", "pont", "echange", "jeux", "sanction", "autre"];

function AddLabelForm({ chain, address, prefill, open }: { chain: Chain; address: string; prefill: Prefill; open: boolean }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <details className="mt-5 rounded-lg border border-border" open={open}>
      <summary className="min-h-11 px-3 text-[13px] font-medium">+ Ajouter une étiquette au dossier</summary>
      <form
        className="space-y-2 border-t border-border p-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const label = String(f.get("label") ?? "").trim();
          if (!label) return setMsg("Saisissez un libellé.");
          try {
            await addAddressLabel(chain, address, {
              label,
              category: String(f.get("category")) as DossierLabel["category"],
              certainty: String(f.get("certainty")) as CertaintyKey,
              basis: String(f.get("basis") ?? ""),
              fromSource: prefill?.fromSource ?? null,
            });
            setMsg("Étiquette ajoutée et inscrite au journal du dossier.");
            form.reset();
          } catch (err) {
            setMsg(err instanceof Error ? err.message : "Enregistrement impossible.");
          }
        }}
      >
        <Input name="label" placeholder="Libellé (ex. Binance — compte de M. X)" defaultValue={prefill?.label ?? ""} maxLength={300} aria-label="Libellé" />
        <div className="grid grid-cols-2 gap-2">
          <select name="category" defaultValue={prefill?.category ?? "autre"} aria-label="Catégorie" className={cn(fieldClass, "w-auto px-2 text-sm")}>
            {CATEGORY_CHOICES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          <select name="certainty" defaultValue={prefill ? "etabli" : "hypothese"} aria-label="Niveau de certitude" className={cn(fieldClass, "w-auto px-2 text-sm")}>
            {(Object.keys(CERTAINTY_LABELS) as CertaintyKey[]).map((c) => (
              <option key={c} value={c}>
                {CERTAINTY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <Input name="basis" placeholder="Fondement (ex. réquisition Binance du 02/12/2026)" maxLength={2000} aria-label="Fondement" />
        {prefill?.fromSource && <p className="text-xs text-muted-foreground">Reprise de : {prefill.fromSource}</p>}
        <p className="text-xs text-muted-foreground">
          « Établi » : confirmé (réquisition, PV…). « Probable » : indice sérieux non confirmé. « Hypothèse » : piste de travail.
        </p>
        <Button type="submit" size="sm">
          Enregistrer l&apos;étiquette
        </Button>
        {msg && <p className="text-xs">{msg}</p>}
      </form>
    </details>
  );
}
