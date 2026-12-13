"use client";

import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/components/dossiers/use-projects";
import { Term } from "@/components/help/term";
import type { Chain } from "@/lib/chains/types";
import type { KnownLabel } from "@/lib/labels/lookup";
import type { DossierLabel } from "@/lib/local/model";
import { addAddressLabel, removeAddressLabel } from "@/lib/local/store";
import type { ProviderTag } from "@/lib/providers/types";
import {
  CATEGORY_LABELS,
  CERTAINTY_HELP,
  CERTAINTY_LABELS,
  type CertaintyKey,
  platformName,
  utcParis,
} from "@/lib/ui/format";
import { addressRef } from "@/lib/chains/detect";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";

const frDate = (d: string | null) =>
  d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d;

/** Ce que la plateforme peut dire, selon la nature de l'adresse (une phrase). */
function platformHint(l: KnownLabel): string {
  if (!l.provenanceVerified) return "Attribution à confirmer par réquisition.";
  if (/dépôt/.test(l.label)) return "Elle sait à quel client cette adresse appartient.";
  return "Elle peut identifier les clients liés à ces fonds.";
}

/** Une étiquette, quelle que soit son origine (liste publique, explorateur, dossier), telle qu'affichée sur la fiche. */
export type LabelItem = {
  key: string;
  origin: "publique" | "explorateur" | "dossier";
  label: string;
  category: string;
  certainty: CertaintyKey;
  /** Ligne « Source : … » du détail. */
  source: React.ReactNode;
  note: string | null;
  official: boolean;
  /** Pour « Reprendre dans le dossier » (null : étiquette déjà dans le dossier, ou sanction). */
  take: NonNullable<Prefill> | null;
  /** Étiquette du dossier : identifiants pour la retirer. */
  dossier: { projectId: string; id: string } | null;
};

function publicItem(l: KnownLabel): LabelItem {
  const official = l.licence.startsWith("Publication officielle");
  return {
    key: `p-${l.source}-${l.label}`,
    origin: "publique",
    label: l.label,
    category: l.category,
    certainty: l.certainty,
    source: (
      <>
        <a className="underline" href={l.sourceUrl} target="_blank" rel="noreferrer noopener">
          {l.source}
        </a>
        {l.sourceRef ? ` (${l.sourceRef})` : ""}
        {official
          ? ` — liste du ${frDate(l.publishedAt) ?? "—"}`
          : ` — licence ${l.licence} — importée le ${utcParis(l.importedAt)}${l.publishedAt ? ` — données de ${l.publishedAt}` : ""}`}
      </>
    ),
    note: l.provenanceVerified ? null : `Provenance non vérifiée : ${l.note}`,
    official,
    take:
      l.category === "sanction"
        ? null
        : { label: l.label, category: l.category, fromSource: `${l.source}${l.sourceRef ? ` (${l.sourceRef})` : ""}` },
    dossier: null,
  };
}

/**
 * Étiquettes de la fiche : la principale (sanction, sinon plateforme) va dans le bandeau ; les autres en pastilles.
 * Les étiquettes posées dans le dossier ouvert (ou la consultation libre) sont comprises.
 */
export function useAddressLabels(chain: Chain, address: string, labels: KnownLabel[], providerTags: ProviderTag[]) {
  const { ready, projects, activeId, scratch } = useProjects();
  const working = ready ? (projects.find((p) => p.id === activeId) ?? scratch) : null;
  const main = labels.find((l) => l.category === "sanction") ?? labels.find((l) => l.category === "plateforme") ?? null;
  const items: LabelItem[] = [];
  for (const l of working?.addresses.find((a) => a.chain === chain && a.address === address)?.labels ?? []) {
    items.push({
      key: `d-${l.id}`,
      origin: "dossier",
      label: l.label,
      category: l.category,
      certainty: l.certainty,
      source: (
        <>
          {working?.kind === "dossier" ? `Dossier ${working.procedureNumber}` : "Consultation libre"}, posée le{" "}
          {utcParis(l.at)}
          {l.basis ? ` — fondement : ${l.basis}` : ""}
          {l.fromSource ? ` — reprise de : ${l.fromSource}` : ""}
        </>
      ),
      note: null,
      official: false,
      take: null,
      dossier: working ? { projectId: working.id, id: l.id } : null,
    });
  }
  for (const l of labels) if (l !== main) items.push(publicItem(l));
  for (const t of providerTags)
    items.push({
      key: `e-${t.source}-${t.label}`,
      origin: "explorateur",
      label: t.label,
      category: "autre",
      certainty: "probable",
      source: t.source,
      note: null,
      official: false,
      take: { label: t.label, category: "autre", fromSource: t.source },
      dossier: null,
    });
  return { main, mainItem: main ? publicItem(main) : null, items };
}

/**
 * Bandeau en tête de la carte de l'adresse : sanction (rouge) ou plateforme (vert, avec la réquisition).
 * Une phrase et la source, rien de plus ; la source ouvre le détail.
 */
export function LabelBand({
  chain,
  address,
  main,
  onDetail,
}: {
  chain: Chain;
  address: string;
  main: KnownLabel | null;
  onDetail: () => void;
}) {
  if (!main) return null;
  const src =
    main.provenanceVerified && main.licence.startsWith("Publication officielle")
      ? `liste du ${frDate(main.publishedAt)}`
      : main.source;
  if (main.category === "sanction")
    return (
      <div role="alert" className="border-b border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive sm:px-5">
        <p className="text-sm font-bold">
          ⚠ Adresse sanctionnée <Term id="ofac" icon />
        </p>
        <p className="text-[13px] font-medium break-words">{main.label}</p>
        <p className="mt-0.5 text-xs">
          Toute opération avec elle peut relever d&apos;un régime de sanctions ·{" "}
          <button type="button" className="underline" onClick={onDetail}>
            {src}
          </button>
        </p>
      </div>
    );
  const name = platformName(main.label);
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 border-b border-in/40 bg-in/10 px-4 py-3 sm:px-5"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-in">
          {main.provenanceVerified && "✓ "}
          {main.label}
        </p>
        <p className="text-xs text-muted-foreground">
          {platformHint(main)} ·{" "}
          <button type="button" className="underline" onClick={onDetail}>
            {src}
          </button>
        </p>
      </div>
      <Link
        href={`/requisition#plateforme:${name}:${addressRef(chain, address)}`}
        className={cn(buttonVariants({ size: "sm" }), "shrink-0")}
      >
        Réquisition →
      </Link>
    </div>
  );
}

const CERT_TONE: Record<CertaintyKey, string> = {
  etabli: "text-etabli",
  probable: "text-probable",
  hypothese: "text-hypothese",
};

const CHIP_TONE: Record<string, string> = {
  sanction: "border-destructive/50 bg-destructive/10 text-destructive",
  plateforme: "border-in/50 bg-in/10 text-in",
  // Fraude, piratage, rançongiciel : à repérer d'un coup d'œil.
  arnaque: "border-probable/60 bg-probable/10 text-probable",
};

/** Pastilles des autres étiquettes (une ligne chacune, détail au toucher). */
export function LabelChips({
  items,
  onOpen,
  empty,
  platformsUnavailable,
  communityUnavailable,
}: {
  items: LabelItem[];
  onOpen: (i: LabelItem) => void;
  empty: boolean;
  platformsUnavailable: boolean;
  communityUnavailable: boolean;
}) {
  const down = [
    platformsUnavailable && "listes officielles des plateformes",
    communityUnavailable && "listes communautaires",
  ]
    .filter(Boolean)
    .join(" et ");
  return (
    <>
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Étiquettes">
          {items.map((i) => (
            <li key={i.key} className="max-w-full">
              <button
                type="button"
                onClick={() => onOpen(i)}
                className={cn(
                  "inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border px-2.5 text-[12.5px] font-medium",
                  CHIP_TONE[i.category] ?? "border-border bg-muted/60 text-foreground",
                )}
              >
                {i.origin === "dossier" && <span className="text-muted-foreground">Dossier :</span>}
                <span className="truncate">{i.label}</span>
                <span className={cn("shrink-0 text-[11px]", CERT_TONE[i.certainty])}>
                  · {CERTAINTY_LABELS[i.certainty]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {empty && (
        <p className="text-xs text-muted-foreground">
          Aucune étiquette connue
          {down
            ? "."
            : " (sanctions OFAC, listes officielles Binance, OKX, KuCoin et listes communautaires consultées)."}
        </p>
      )}
      {down && (
        <p className="text-xs text-probable">
          {down[0].toUpperCase() + down.slice(1)} injoignables : réessayez plus tard.
        </p>
      )}
    </>
  );
}

function Panel({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden onClick={onClose} className="fixed inset-0 z-40 hidden bg-black/35 sm:block" />
      <Sheet
        onClose={onClose}
        label={label}
        className="sm:fixed sm:inset-y-0 sm:right-0 sm:z-50 sm:w-[25rem] sm:overflow-y-auto sm:rounded-none sm:border-y-0 sm:border-r-0"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">{label}</h2>
          <SheetClose />
        </div>
        {children}
      </Sheet>
    </>
  );
}

/** Détail d'une étiquette : source, certitude, et ce qu'on peut en faire. */
export function LabelDetail({
  chain,
  address,
  item,
  onClose,
  onTake,
}: {
  chain: Chain;
  address: string;
  item: LabelItem;
  onClose: () => void;
  onTake: (p: NonNullable<Prefill>) => void;
}) {
  const name = platformName(item.label);
  return (
    <Panel label="Étiquette" onClose={onClose}>
      <p className="eyebrow">
        {CATEGORY_LABELS[item.category] ?? item.category} ·{" "}
        <Term id="certitude">
          <span title={CERTAINTY_HELP[item.certainty]}>{CERTAINTY_LABELS[item.certainty]}</span>
        </Term>
      </p>
      <p className="text-lg font-bold break-words">{item.label}</p>
      <p className="text-sm text-muted-foreground">Source : {item.source}</p>
      {item.note && <p className="text-xs text-probable">{item.note}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {item.category === "plateforme" && item.origin !== "dossier" && (
          <Link
            href={`/requisition#plateforme:${name}:${addressRef(chain, address)}`}
            className={buttonVariants({ size: "sm" })}
          >
            Préparer la réquisition →
          </Link>
        )}
        {item.take && (
          <Button size="sm" variant="outline" onClick={() => onTake(item.take!)}>
            Reprendre dans le dossier
          </Button>
        )}
        {item.dossier && (
          <Button
            size="sm"
            variant="outline"
            className="text-destructive"
            onClick={() => {
              void removeAddressLabel(item.dossier!.projectId, chain, address, item.dossier!.id);
              onClose();
            }}
          >
            Retirer du dossier
          </Button>
        )}
      </div>
    </Panel>
  );
}

/** Ajout d'une étiquette au dossier ouvert (vide, ou reprise d'une étiquette publique). */
export function AddLabelPanel({
  chain,
  address,
  prefill,
  onClose,
}: {
  chain: Chain;
  address: string;
  prefill: Prefill;
  onClose: () => void;
}) {
  return (
    <Panel label="Ajouter une étiquette au dossier" onClose={onClose}>
      <AddLabelForm chain={chain} address={address} prefill={prefill} />
    </Panel>
  );
}

export type Prefill = { label: string; category: DossierLabel["category"]; fromSource: string | null } | null;

const CATEGORY_CHOICES: DossierLabel["category"][] = [
  "plateforme",
  "suspect",
  "victime",
  "arnaque",
  "melangeur",
  "pont",
  "echange",
  "jeux",
  "sanction",
  "autre",
];

function AddLabelForm({ chain, address, prefill }: { chain: Chain; address: string; prefill: Prefill }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form
      className="space-y-2"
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
      <Input
        name="label"
        placeholder="Libellé (ex. Binance — compte de M. X)"
        defaultValue={prefill?.label ?? ""}
        maxLength={300}
        aria-label="Libellé"
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          name="category"
          defaultValue={prefill?.category ?? "autre"}
          aria-label="Catégorie"
          className={cn(fieldClass, "w-auto px-2 text-sm")}
        >
          {CATEGORY_CHOICES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <select
          name="certainty"
          defaultValue={prefill ? "etabli" : "hypothese"}
          aria-label="Niveau de certitude"
          className={cn(fieldClass, "w-auto px-2 text-sm")}
        >
          {(Object.keys(CERTAINTY_LABELS) as CertaintyKey[]).map((c) => (
            <option key={c} value={c}>
              {CERTAINTY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>
      <Input
        name="basis"
        placeholder="Fondement (ex. réquisition Binance du 02/12/2026)"
        maxLength={2000}
        aria-label="Fondement"
      />
      {prefill?.fromSource && <p className="text-xs text-muted-foreground">Reprise de : {prefill.fromSource}</p>}
      <p className="text-xs text-muted-foreground">
        « Établi » : confirmé (réquisition, PV…). « Probable » : indice sérieux non confirmé. « Hypothèse » : piste de
        travail.
      </p>
      <Button type="submit" size="sm">
        Enregistrer l&apos;étiquette
      </Button>
      {msg && <p className="text-xs">{msg}</p>}
    </form>
  );
}
