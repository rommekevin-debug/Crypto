"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import Link from "next/link";
import { addressRef } from "@/lib/chains/detect";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHead, PageHeader, SectionHead } from "@/components/ui/card";
import { PrejudiceCard } from "./prejudice-card";
import { fieldClass, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AuditRecord } from "@/lib/audit/record";
import { CHAIN_LABELS } from "@/lib/chains/types";
import type { Project } from "@/lib/local/model";
import {
  convertScratch,
  createProject,
  deleteProject,
  exportProject,
  importProject,
  type IntegrityReport,
  setActive,
  updateAddressNote,
  verifyStoredProject,
} from "@/lib/local/store";
import { postJson } from "@/lib/ui/api";
import { type ExportedFile, exportAs } from "@/lib/export/run";
import { download, share, signExport } from "@/lib/export/deliver";
import { Term } from "@/components/help/term";
import { IconCheck, IconDoc, IconDownload, IconFolder, IconList, IconPlus, IconSearch, IconShield, IconWallet } from "@/components/ui/icons";
import { AnimatedTabs } from "@/components/ui/animated-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { ToneLogo } from "@/components/ui/tone-logo";
import { CATEGORY_LABELS, CERTAINTY_LABELS, short, utcParis, pl } from "@/lib/ui/format";
import { useProjects } from "./use-projects";

/* ---------- Appels serveur : signature d'export et vérification des signatures ---------- */

async function verify(records: AuditRecord[]): Promise<{ total: number; valid: number }> {
  const r = await postJson<{ total: number; valid: number }>("/api/journal/verifier", { records });
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

type FileOut = Pick<ExportedFile, "filename" | "content" | "sha256" | "bytes"> & { mime?: string };

/* ---------- Page ---------- */

type Tab = "ouvert" | "dossiers" | "nouveau" | "importer" | "exporter";

export function DossiersView() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  const active = projects.find((p) => p.id === activeId) ?? null;
  const hasScratch = !!scratch && scratch.journal.length > 0;
  const [chosen, setChosen] = useState<Tab | null>(null);
  // Onglet par défaut : le dossier ouvert s'il existe, sinon la liste des dossiers enregistrés, sinon créer.
  const tab: Tab = chosen ?? (active || hasScratch ? "ouvert" : projects.length ? "dossiers" : "nouveau");
  const go = (t: Tab) => {
    setChosen(t);
    window.scrollTo(0, 0);
  };

  const tabs: { id: Tab; label: string; short: string; hint: string; icon: React.ReactNode }[] = [
    {
      id: "ouvert",
      short: "Ouvert",
      label: active ? "Dossier ouvert" : "Consultation libre",
      hint: active ? active.procedureNumber : hasScratch ? `${scratch?.addresses.length ?? 0} ${pl(scratch?.addresses.length ?? 0, "adresse", "adresses")}` : "aucun",
      icon: <IconFolder width={16} height={16} />,
    },
    { id: "dossiers", short: "Mes dossiers", label: "Mes dossiers", hint: `${projects.length} ${pl(projects.length, "enregistré", "enregistrés")}`, icon: <IconList width={16} height={16} /> },
    { id: "nouveau", short: "Nouveau", label: "Nouveau dossier", hint: "n° de procédure", icon: <IconPlus width={16} height={16} /> },
    { id: "importer", short: "Importer", label: "Importer un dossier", hint: "fichier .json", icon: <IconDownload width={16} height={16} /> },
    { id: "exporter", short: "Exporter", label: "Exporter un dossier", hint: "PDF, CSV, sauvegarde", icon: <IconDoc width={16} height={16} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Dossiers" title="Vos dossiers">
        Enregistrés dans cet appareil uniquement.
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-[13rem_1fr] md:items-start">
        <AnimatedTabs
          label="Sections des dossiers"
          vertical
          pillClassName="rounded-lg"
          value={tab}
          onChange={go}
          // Téléphone : les cinq onglets sur une ligne, icône au-dessus du nom ; ordinateur et tablette : colonne à gauche.
          className="grid w-full grid-cols-5 rounded-xl md:sticky md:top-20 md:flex md:flex-col md:overflow-visible"
          tabClassName="flex min-h-15 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1.5 text-center whitespace-normal md:min-h-11 md:flex-row md:justify-start md:gap-2.5 md:px-3 md:py-2 md:text-left"
          items={tabs.map((t) => ({
            id: t.id,
            label: (
              <>
                {t.icon}
                <span className="min-w-0">
                  <span className="block text-[11px] leading-tight md:hidden">{t.short}</span>
                  <span className="hidden whitespace-nowrap md:block">{t.label}</span>
                  <span className={`mono hidden truncate text-[11px] font-normal md:block ${tab === t.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{t.hint}</span>
                </span>
              </>
            ),
          }))}
        />
        <div className="min-w-0 space-y-4" role="tabpanel">
          <StorageNotice />
          {error && <Card className="border-destructive text-sm text-destructive">{error}</Card>}
          {tab === "ouvert" &&
            ready &&
            (active ? (
              <ProjectCard project={active} active onExport={() => go("exporter")} />
            ) : hasScratch && scratch ? (
              <ScratchCard scratch={scratch} onExport={() => go("exporter")} />
            ) : (
              <EmptyState
                icon={IconFolder}
                tone="var(--in)"
                title="Aucun dossier ouvert"
                action={
                  <>
                    <Button size="sm" onClick={() => go("nouveau")}>
                      <IconPlus width={16} height={16} strokeWidth={2.1} />
                      Créer un dossier
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => go("dossiers")}>
                      Mes dossiers
                    </Button>
                  </>
                }
              >
                Les consultations se font en « consultation libre ». Ouvrez un dossier pour les rattacher à une procédure.
              </EmptyState>
            ))}
          {tab === "dossiers" &&
            ready &&
            (projects.length > 0 ? (
              <Card>
                <CardHead icon={IconList} tone="var(--in)" eyebrow="Dans cet appareil" title="Mes dossiers" />
                <ul className="divide-y divide-border">
                  {projects.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                      <span className="mr-auto min-w-0">
                        <span className="mono font-semibold">{p.procedureNumber}</span> — {p.title}
                        <span className="block text-xs text-muted-foreground">
                          {p.addresses.length} {pl(p.addresses.length, "adresse", "adresses")} · modifié le {utcParis(p.updatedAt)}
                        </span>
                      </span>
                      {p.id === activeId ? (
                        <Button size="sm" variant="ghost" onClick={() => go("ouvert")}>
                          <span className="size-2 rounded-full bg-in" aria-hidden="true" />
                          Ouvert
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await setActive(p.id);
                            go("ouvert");
                          }}
                        >
                          Ouvrir
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            ) : (
              <EmptyState
                icon={IconFolder}
                tone="var(--in)"
                title="Aucun dossier enregistré"
                action={
                  <>
                    <Button size="sm" onClick={() => go("nouveau")}>
                      <IconPlus width={16} height={16} strokeWidth={2.1} />
                      Créer un dossier
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => go("importer")}>
                      Importer un dossier
                    </Button>
                  </>
                }
              >
                Créez un dossier à partir du n° de procédure, ou importez un dossier exporté depuis un autre appareil.
              </EmptyState>
            ))}
          {tab === "nouveau" && <CreateCard onCreated={() => go("ouvert")} />}
          {tab === "importer" && <ImportCard onImported={() => go("ouvert")} />}
          {tab === "exporter" && ready && <ExportTab projects={projects} scratch={hasScratch ? scratch : null} activeId={activeId} onCreate={() => go("nouveau")} />}
        </div>
      </div>
    </div>
  );
}

/** Onglet « Exporter un dossier » : choix du dossier (l'ouvert par défaut), puis rapport PDF, tableau CSV ou sauvegarde. */
function ExportTab({ projects, scratch, activeId, onCreate }: { projects: Project[]; scratch: Project | null; activeId: string | null; onCreate: () => void }) {
  const choices = [...projects, ...(scratch ? [scratch] : [])];
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? activeId ?? choices[0]?.id ?? null;
  const project = choices.find((p) => p.id === id) ?? null;
  if (!project)
    return (
      <EmptyState
        icon={IconDoc}
        tone="var(--hypothese)"
        title="Aucun dossier à exporter"
        action={
          <Button size="sm" onClick={onCreate}>
            <IconPlus width={16} height={16} strokeWidth={2.1} />
            Créer un dossier
          </Button>
        }
      >
        Les exports partent d&apos;un dossier : créez-en un, puis consultez les adresses de la procédure.
      </EmptyState>
    );
  return (
    <Card className="space-y-4">
      <CardHead icon={IconDoc} tone="var(--hypothese)" eyebrow="Fichier à joindre ou à sauvegarder" title="Exporter un dossier" />
      {choices.length > 1 && (
        <div>
          <label htmlFor="export-pick" className="eyebrow mb-1.5 block">
            Dossier
          </label>
          <select id="export-pick" value={project.id} onChange={(e) => setPicked(e.target.value)} className={cn(fieldClass, "text-sm")}>
            {choices.map((p) => (
              <option key={p.id} value={p.id}>
                {p.kind === "dossier" ? `${p.procedureNumber} — ${p.title}` : "Consultation libre"}
                {p.id === activeId ? " (ouvert)" : ""}
              </option>
            ))}
          </select>
        </div>
      )}
      <ExportPanel key={project.id} project={project} />
    </Card>
  );
}

function StorageNotice() {
  useEffect(() => {
    // Demande au navigateur de ne pas effacer les dossiers de lui-même (espace utilisé : page Paramètres).
    void navigator.storage?.persist?.().catch(() => undefined);
  }, []);
  return (
    <details className="rounded-xl border border-probable/30 bg-probable/5 text-xs">
      <summary className="px-3.5 py-2.5">
        <span className="size-1.5 shrink-0 rounded-full bg-probable" aria-hidden="true" />
        <span>
          <strong className="font-medium">Exportez régulièrement</strong> : le navigateur peut effacer ses données.
        </span>
      </summary>
      <p className="px-3.5 pb-3 leading-relaxed text-muted-foreground">
        Les dossiers sont enregistrés uniquement dans ce navigateur, jamais sur le serveur. Ils peuvent être effacés (nettoyage, navigation
        privée ; sur iPhone, après 7 jours sans visite si le site n&apos;est pas ajouté à l&apos;écran d&apos;accueil). Le fichier de sauvegarde
        se réimporte sur n&apos;importe quel appareil.
      </p>
    </details>
  );
}

const EXPORTS = [
  { kind: "pdf", title: "Rapport PDF", desc: "Schéma, tableaux, étiquettes — à joindre à la procédure", icon: "PDF" },
  { kind: "csv", title: "Tableau CSV", desc: "Transactions parcourues, pour un tableur", icon: "CSV" },
  { kind: "json", title: "Sauvegarde", desc: "Dossier complet, à réimporter", icon: "JSON" },
] as const;

function ExportPanel({ project }: { project: Project }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<FileOut | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (kind: (typeof EXPORTS)[number]["kind"]) => {
    setBusy(kind);
    setMsg(null);
    try {
      const r = kind === "json" ? await exportProject(project.id, signExport) : await exportAs(project.id, kind, signExport);
      setResult(r);
      if (!(await share(r))) download(r);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Export impossible.");
    }
    setBusy(null);
  };
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-3">
        {EXPORTS.map((x) => (
          <button
            key={x.kind}
            type="button"
            disabled={busy !== null}
            onClick={() => void run(x.kind)}
            className="group flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-foreground/25 hover:bg-muted/50 disabled:opacity-50 sm:flex-col sm:items-start"
          >
            <span className="mono flex h-9 w-11 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-semibold tracking-wider text-muted-foreground group-hover:text-foreground">
              {busy === x.kind ? "…" : x.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{x.kind === "json" ? "Exporter le dossier (sauvegarde)" : x.title}</span>
              <span className="block text-xs text-muted-foreground">{x.desc}</span>
            </span>
          </button>
        ))}
      </div>
      {result && (
        <div className="rounded-lg border border-in/30 bg-in/5 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-medium text-in">
            <IconCheck width={15} height={15} strokeWidth={2.25} /> Fichier produit
          </p>
          <p className="mono mt-1 break-all">{result.filename}</p>
          <p className="mt-2 text-muted-foreground">
            Empreinte <Term id="sha256">SHA-256</Term> — à noter en procédure, elle prouve que le fichier n&apos;a pas été modifié :
          </p>
          <p className="mono mt-0.5 break-all text-foreground">{result.sha256}</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => download(result)}>
            Télécharger à nouveau
          </Button>
        </div>
      )}
      {msg && <p className="text-xs text-destructive">{msg}</p>}
    </div>
  );
}

/** Journal d'audit et contrôle d'intégrité, regroupés et repliés : utiles pour la procédure, pas au quotidien. */
function Traceability({ project }: { project: Project }) {
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<IntegrityReport | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <details className="rounded-lg border border-border text-sm">
      <summary className="px-3 py-2.5 text-[13px] text-muted-foreground">
        <IconShield width={16} height={16} />
        Traçabilité
        <span className="mono text-[11px]">· {project.journal.length}</span>
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        <p className="text-xs text-muted-foreground">
          Chaque consultation est horodatée et signée par le serveur, avec l&apos;empreinte de la réponse reçue. Ce journal figure en entier dans le
          rapport PDF.
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            try {
              setReport(await verifyStoredProject(project.id, verify));
            } catch (e) {
              setMsg(e instanceof Error ? e.message : "Vérification impossible.");
            }
            setBusy(false);
          }}
        >
          Vérifier l&apos;intégrité
        </Button>
        {report && <IntegrityView report={report} />}
        {msg && <p className="text-xs text-destructive">{msg}</p>}
        <JournalView project={project} />
      </div>
    </details>
  );
}

function IntegrityView({ report }: { report: IntegrityReport }) {
  const okSig = report.signatures.invalid === 0;
  const okRaw = report.raw.corrupted === 0;
  return (
    <div className={`rounded-md border p-2 text-xs ${okSig && okRaw ? "border-in" : "border-destructive"}`}>
      <p className={okSig ? "text-in" : "text-destructive"}>
        {okSig ? "✓" : "✗"} Signatures du journal : {report.signatures.valid}/{report.signatures.total} valides
      </p>
      <p className={okRaw ? "text-in" : "text-destructive"}>
        {okRaw ? "✓" : "✗"} Réponses brutes : {report.raw.present}/{report.raw.expected} présentes, {report.raw.corrupted} {pl(report.raw.corrupted, "altérée", "altérées")}
      </p>
      <p className="mt-1 text-muted-foreground">
        La signature prouve que l&apos;enregistrement n&apos;a pas été modifié depuis sa création par ce serveur (clé APP_SECRET).
      </p>
    </div>
  );
}

function ProjectCard({ project, active, onExport }: { project: Project; active?: boolean; onExport: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <Card className="space-y-5">
      <div>
        <div className="flex items-start gap-3">
          <ToneLogo icon={IconFolder} tone="var(--in)" size={44} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {active && <span className="size-2 rounded-full bg-in shadow-[0_0_0_3px] shadow-in/20" aria-hidden="true" />}
              <p className="eyebrow">{active ? "Dossier ouvert" : "Dossier"}</p>
              <span className="mono ml-auto text-[11px] text-muted-foreground">créé le {project.createdAt.slice(0, 10)}</span>
            </div>
            <h2 className="mt-1 text-xl font-semibold">
              <span className="mono">{project.procedureNumber}</span>
              <span className="block text-base font-normal text-muted-foreground">{project.title}</span>
            </h2>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border text-center">
          {[
            ["Adresses", project.addresses.length],
            ["Flux au graphe", project.flows.length],
            ["Transactions vues", project.seen.length],
          ].map(([k, v]) => (
            <div key={k} className="bg-card px-2 py-2.5">
              <dd className="mono text-lg font-semibold">{v}</dd>
              <dt className="text-[11px] text-muted-foreground">{k}</dt>
            </div>
          ))}
        </dl>
      </div>
      <PrejudiceCard project={project} active={active} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onExport}>
          <IconDoc width={16} height={16} />
          Exporter ce dossier
        </Button>
        <Link href="/requisition" className={buttonVariants({ size: "sm", variant: "ghost" })}>
          Préparer une réquisition →
        </Link>
      </div>
      <AddressList project={project} />
      <Traceability project={project} />
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {active && (
          <Button size="sm" variant="outline" onClick={() => void setActive(null)}>
            Fermer le dossier
          </Button>
        )}
        {!confirmDelete ? (
          <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => setConfirmDelete(true)}>
            Supprimer…
          </Button>
        ) : (
          <span className="flex w-full flex-wrap items-center gap-2 text-xs">
            Supprimer de cet appareil (pensez à exporter avant) ?
            <Button size="sm" variant="destructive" onClick={() => void deleteProject(project.id)}>
              Oui, supprimer
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>
              Annuler
            </Button>
          </span>
        )}
      </div>
    </Card>
  );
}

function AddressList({ project }: { project: Project }) {
  if (project.addresses.length === 0)
    return (
      <EmptyState
        icon={IconWallet}
        tone="var(--etabli)"
        title="Aucune adresse consultée"
        action={
          <Link href="/#recherche" className={buttonVariants({ size: "sm" })}>
            Rechercher une adresse
          </Link>
        }
      >
        Chaque adresse ouverte pendant que ce dossier est ouvert s&apos;inscrit ici, avec son journal.
      </EmptyState>
    );
  return (
    <div>
      <div className="mb-2">
        <SectionHead icon={IconWallet} tone="var(--etabli)">
          Adresses consultées
        </SectionHead>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {project.addresses.map((a) => (
          <li key={`${a.chain}:${a.address}`} className="p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>
                <ChainIcon chain={a.chain} size={14} />
                {CHAIN_LABELS[a.chain]}
              </Badge>
              <a className="mono text-[13px] font-medium hover:text-primary" href={`/adresse#${addressRef(a.chain, a.address)}`} title={a.address}>
                {short(a.address, 10)}
              </a>
              <span className="mono ml-auto text-[11px] text-muted-foreground">
                {a.consultations}× · {a.lastConsultedAt.slice(0, 10)}
              </span>
            </div>
            {a.labels.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {a.labels.map((l) => (
                  <Badge key={l.id} variant={l.category === "sanction" ? "danger" : l.certainty} title={`${CATEGORY_LABELS[l.category]} — ${CERTAINTY_LABELS[l.certainty]}${l.basis ? ` — ${l.basis}` : ""}`}>
                    {l.label} · {CERTAINTY_LABELS[l.certainty]}
                  </Badge>
                ))}
              </div>
            )}
            <NoteField projectId={project.id} chain={a.chain} address={a.address} initial={a.note} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function NoteField({ projectId, chain, address, initial }: { projectId: string; chain: Project["addresses"][number]["chain"]; address: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(true);
  return (
    <label className="mt-1 block text-xs">
      <span className="sr-only">Note</span>
      <textarea
        className="mt-1 w-full rounded-md border-[1.5px] border-foreground/15 bg-muted/60 p-2 text-[13px] outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/75 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/20"
        rows={1}
        placeholder="Ajouter une note…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
        }}
        onBlur={async () => {
          if (saved) return;
          await updateAddressNote(projectId, chain, address, value);
          setSaved(true);
        }}
      />
      {!saved && <span className="text-muted-foreground">Enregistrée en quittant le champ.</span>}
    </label>
  );
}

const ACTION_LABELS: Record<string, string> = {
  consultation: "Consultation",
  export: "Export",
  creation: "Création",
  "cache-local": "Cache local",
  import: "Import",
  conversion: "Conversion",
};

function JournalView({ project }: { project: Project }) {
  const [all, setAll] = useState(false);
  const entries = [...project.journal].reverse();
  const shown = all ? entries : entries.slice(0, 30);
  return (
    <div>
      <p className="eyebrow mb-2">Journal d&apos;audit</p>
      <ol className="space-y-2 text-xs">
        {shown.map((e) =>
          e.type === "signed" ? (
            <li key={e.record.id} className="border-l-2 border-etabli pl-2">
              <span className="font-medium">{ACTION_LABELS[e.record.action]}</span> · {utcParis(e.record.at)} · {e.record.source}
              {e.record.fromCache && " (cache serveur)"}
              {e.record.address && <span className="mono block">{short(e.record.address, 10)}</span>}
              {e.record.requestUrl && <span className="mono block break-all text-muted-foreground">{e.record.requestUrl}</span>}
              {e.record.sha256 && <span className="mono block break-all text-muted-foreground">SHA-256 {e.record.sha256}</span>}
            </li>
          ) : (
            <li key={e.id} className="border-l-2 border-border pl-2">
              <span className="font-medium">{ACTION_LABELS[e.action]}</span> · {utcParis(e.at)} · {e.detail}
            </li>
          ),
        )}
      </ol>
      {!all && entries.length > 30 && (
        <Button size="sm" variant="outline" className="mt-2" onClick={() => setAll(true)}>
          Tout afficher ({entries.length})
        </Button>
      )}
    </div>
  );
}

function ScratchCard({ scratch, onExport }: { scratch: Project; onExport: () => void }) {
  const [num, setNum] = useState("");
  const [title, setTitle] = useState("");
  const [confirm, setConfirm] = useState(false);
  return (
    <Card>
      <CardHead icon={IconSearch} tone="var(--etabli)" eyebrow="Sans dossier" title="Consultation libre en cours" />
      <p className="mb-3 text-xs text-muted-foreground">
        {scratch.addresses.length} {pl(scratch.addresses.length, "adresse consultée", "adresses consultées")} hors dossier. Vous pouvez les enregistrer comme dossier (journal conservé).
      </p>
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (num.trim() && title.trim()) void convertScratch(num, title);
        }}
      >
        <Input placeholder="N° de procédure" value={num} onChange={(e) => setNum(e.target.value)} maxLength={200} required />
        <Input placeholder="Intitulé" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={500} required />
        <Button type="submit" size="sm">
          Enregistrer comme dossier
        </Button>
      </form>
      <div className="mt-3">
        <Button size="sm" variant="outline" onClick={onExport}>
          <IconDoc width={16} height={16} />
          Exporter la consultation
        </Button>
      </div>
      <AddressList project={scratch} />
      <div className="mt-3">
        {!confirm ? (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirm(true)}>
            Effacer la consultation libre…
          </Button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-xs">
            Effacer ?
            <Button size="sm" variant="destructive" onClick={() => void deleteProject(scratch.id)}>
              Oui
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>
              Non
            </Button>
          </span>
        )}
      </div>
    </Card>
  );
}

function CreateCard({ onCreated }: { onCreated: () => void }) {
  const [num, setNum] = useState("");
  const [title, setTitle] = useState("");
  return (
    <Card>
      <CardHead icon={IconPlus} tone="var(--primary)" eyebrow="N° de procédure" title="Nouveau dossier" />
      <form
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!num.trim() || !title.trim()) return;
          await createProject(num, title);
          setNum("");
          setTitle("");
          onCreated();
        }}
      >
        <Input placeholder="N° de procédure (texte libre)" value={num} onChange={(e) => setNum(e.target.value)} maxLength={200} required />
        <Input placeholder="Intitulé" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={500} required />
        <Button type="submit">Créer et ouvrir</Button>
      </form>
    </Card>
  );
}

function ImportCard({ onImported }: { onImported: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; report?: IntegrityReport } | null>(null);
  return (
    <Card>
      <CardHead icon={IconDownload} tone="var(--hypothese)" eyebrow="Depuis un fichier" title="Importer un dossier exporté" />
      <p className="mb-2 text-xs text-muted-foreground">Choisissez un fichier « kryptoflux_….json » ou « traceur_….json », depuis ce téléphone, un ordinateur ou une clé.</p>
      <label htmlFor="import-file" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Choisir un fichier…
      </label>
      <input
        id="import-file"
        ref={input}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          setMsg(null);
          try {
            if (f.size > 200 * 1024 * 1024) throw new Error("Fichier trop volumineux (plus de 200 Mo).");
            const r = await importProject(await f.text(), verify);
            await setActive(r.project.id);
            setMsg({
              ok: r.report.signatures.invalid === 0 && r.report.raw.corrupted === 0,
              text: `Dossier « ${r.project.title} » importé et ouvert${r.renamed ? " (copie : un dossier identique existait déjà)" : ""}. SHA-256 du fichier : ${r.fileSha256}`,
              report: r.report,
            });
          } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : "Import impossible." });
          }
          setBusy(false);
          if (input.current) input.current.value = "";
        }}
      />
      {busy && <p className="mt-2 animate-pulse text-xs">Vérification du fichier…</p>}
      {msg && (
        <div className="mt-2 space-y-2 text-xs">
          <p className={msg.ok ? "text-in break-all" : "text-destructive break-all"}>{msg.text}</p>
          {msg.report && <IntegrityView report={msg.report} />}
          {msg.report && (
            <Button size="sm" onClick={onImported}>
              Voir le dossier importé
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
