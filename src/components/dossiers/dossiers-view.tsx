"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Term } from "@/components/help/term";
import { CATEGORY_LABELS, CERTAINTY_LABELS, short, utc } from "@/lib/ui/format";
import { useProjects } from "./use-projects";

/* ---------- Appels serveur : signature d'export et vérification des signatures ---------- */

async function signExport(sha256: string, label: string): Promise<AuditRecord> {
  const r = await postJson<AuditRecord>("/api/journal/signer-export", { sha256, label });
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

async function verify(records: AuditRecord[]): Promise<{ total: number; valid: number }> {
  const r = await postJson<{ total: number; valid: number }>("/api/journal/verifier", { records });
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

type FileOut = Pick<ExportedFile, "filename" | "content" | "sha256" | "bytes"> & { mime?: string };

function download(e: FileOut) {
  const blob = new Blob([e.content], { type: e.mime ?? "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = e.filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function share(e: FileOut): Promise<boolean> {
  const file = new File([e.content], e.filename, { type: e.mime ?? "application/json" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: e.filename });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.ceil(n / 1024)} Ko` : `${(n / 1024 / 1024).toFixed(1)} Mo`);

/* ---------- Page ---------- */

export function DossiersView() {
  const { ready, error, projects, activeId, scratch } = useProjects();
  const active = projects.find((p) => p.id === activeId) ?? null;
  const others = projects.filter((p) => p.id !== activeId);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Dossiers</h1>
      <StorageNotice />
      {error && <Card className="border-destructive text-sm text-destructive">{error}</Card>}
      {ready && active && <ProjectCard project={active} active />}
      {ready && !active && scratch && scratch.journal.length > 0 && <ScratchCard scratch={scratch} />}
      <CreateCard />
      <ImportCard />
      {others.length > 0 && (
        <Card>
          <CardTitle>Autres dossiers enregistrés dans cet appareil</CardTitle>
          <ul className="space-y-3">
            {others.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-auto">
                  <strong>{p.procedureNumber}</strong> — {p.title}
                  <span className="block text-xs text-muted-foreground">
                    {p.addresses.length} adresse(s) · modifié le {utc(p.updatedAt)}
                  </span>
                </span>
                <Button size="sm" onClick={() => void setActive(p.id)}>
                  Ouvrir
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function StorageNotice() {
  const [usage, setUsage] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    void (async () => {
      try {
        const est = await navigator.storage?.estimate?.();
        if (est?.usage !== undefined) setUsage(kb(est.usage));
        setPersisted((await navigator.storage?.persist?.()) ?? null);
      } catch {
        /* API non disponible */
      }
    })();
  }, []);
  return (
    <p className="rounded-md border border-probable/50 bg-probable/10 p-3 text-xs">
      Les dossiers sont enregistrés <strong>uniquement dans cet appareil</strong> (navigateur), jamais sur le serveur. Le navigateur
      peut les effacer (nettoyage, navigation privée ; sur iPhone, après 7 jours sans ouvrir le site s&apos;il n&apos;est pas ajouté à
      l&apos;écran d&apos;accueil). <strong>Exportez régulièrement le fichier du dossier</strong> : c&apos;est la sauvegarde durable,
      que l&apos;on peut ré-importer sur n&apos;importe quel appareil.
      {usage && <span className="mt-1 block text-muted-foreground">Espace utilisé : {usage}{persisted ? " · stockage persistant accordé" : ""}</span>}
    </p>
  );
}

function ExportPanel({ project }: { project: Project }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FileOut | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [report, setReport] = useState<IntegrityReport | null>(null);
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        <strong>Sauvegarde</strong> : fichier complet, réimportable. <strong>Rapport PDF</strong> : schéma des flux, tableaux, étiquettes
        et journal, à joindre à la procédure. <strong>Tableau CSV</strong> : transactions parcourues, à ouvrir dans un tableur.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            try {
              const r = await exportProject(project.id, signExport);
              setResult(r);
              if (!(await share(r))) download(r);
            } catch (e) {
              setMsg(e instanceof Error ? e.message : "Export impossible.");
            }
            setBusy(false);
          }}
        >
          Exporter le dossier (sauvegarde)
        </Button>
        {(["pdf", "csv"] as const).map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              try {
                const r = await exportAs(project.id, kind, signExport);
                setResult(r);
                if (!(await share(r))) download(r);
              } catch (e) {
                setMsg(e instanceof Error ? e.message : "Export impossible.");
              }
              setBusy(false);
            }}
          >
            {kind === "pdf" ? "Rapport PDF" : "Tableau CSV"}
          </Button>
        ))}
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
      </div>
      {result && (
        <div className="rounded-md bg-muted/60 p-2 text-xs">
          <p>
            Fichier <span className="mono">{result.filename}</span> ({kb(result.bytes)})
          </p>
          <p>
            Empreinte <Term id="sha256">SHA-256</Term> : <span className="mono break-all">{result.sha256}</span>
          </p>
          <p className="text-muted-foreground">
            Empreinte horodatée et signée par le serveur, inscrite au <Term id="journal">journal</Term> du dossier. Notez-la en procédure :
            elle permet de prouver que le fichier n&apos;a pas été modifié.
          </p>
          <Button size="sm" variant="outline" className="mt-1" onClick={() => download(result)}>
            Télécharger à nouveau
          </Button>
        </div>
      )}
      {report && <IntegrityView report={report} />}
      {msg && <p className="text-xs text-destructive">{msg}</p>}
    </div>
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
        {okRaw ? "✓" : "✗"} Réponses brutes : {report.raw.present}/{report.raw.expected} présentes, {report.raw.corrupted} altérée(s)
      </p>
      <p className="mt-1 text-muted-foreground">
        La signature prouve que l&apos;enregistrement n&apos;a pas été modifié depuis sa création par ce serveur (clé APP_SECRET).
      </p>
    </div>
  );
}

function ProjectCard({ project, active }: { project: Project; active?: boolean }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const signed = project.journal.filter((e) => e.type === "signed").length;
  return (
    <Card className={active ? "border-primary" : ""}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {active && <Badge variant="etabli">Dossier ouvert</Badge>}
        <span className="text-xs text-muted-foreground">créé le {utc(project.createdAt)}</span>
      </div>
      <h2 className="text-lg font-semibold">
        {project.procedureNumber} — {project.title}
      </h2>
      <p className="mb-3 text-xs text-muted-foreground">
        {project.addresses.length} adresse(s) · {signed} consultation(s) signée(s) · {project.journal.length} entrée(s) au journal
      </p>
      <ExportPanel project={project} />
      <AddressList project={project} />
      <JournalView project={project} />
      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
        {active && (
          <Button size="sm" variant="outline" onClick={() => void setActive(null)}>
            Fermer le dossier
          </Button>
        )}
        {!confirmDelete ? (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}>
            Supprimer de cet appareil…
          </Button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-xs">
            Supprimer définitivement (pensez à exporter avant) ?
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
  if (project.addresses.length === 0) return <p className="mt-3 text-sm text-muted-foreground">Aucune adresse consultée pour l&apos;instant.</p>;
  return (
    <details className="mt-3" open>
      <summary className="cursor-pointer py-1 text-sm font-medium">Adresses ({project.addresses.length})</summary>
      <ul className="mt-2 space-y-3">
        {project.addresses.map((a) => (
          <li key={`${a.chain}:${a.address}`} className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{CHAIN_LABELS[a.chain]}</Badge>
              <a className="mono text-primary" href={`/adresse#${a.address}`} title={a.address}>
                {short(a.address, 10)}
              </a>
              <span className="text-xs text-muted-foreground">
                {a.consultations} consult. · dernière {utc(a.lastConsultedAt)}
              </span>
            </div>
            {a.labels.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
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
    </details>
  );
}

function NoteField({ projectId, chain, address, initial }: { projectId: string; chain: Project["addresses"][number]["chain"]; address: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(true);
  return (
    <label className="mt-1 block text-xs">
      <span className="sr-only">Note</span>
      <textarea
        className="mt-1 w-full rounded-md border border-border bg-background p-2 text-sm"
        rows={2}
        placeholder="Note libre sur cette adresse…"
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
    <details className="mt-3">
      <summary className="cursor-pointer py-1 text-sm font-medium">Journal d&apos;audit ({project.journal.length})</summary>
      <ol className="mt-2 space-y-2 text-xs">
        {shown.map((e) =>
          e.type === "signed" ? (
            <li key={e.record.id} className="border-l-2 border-etabli pl-2">
              <span className="font-medium">{ACTION_LABELS[e.record.action]}</span> · {utc(e.record.at)} · {e.record.source}
              {e.record.fromCache && " (cache serveur)"}
              {e.record.address && <span className="mono block">{short(e.record.address, 10)}</span>}
              {e.record.requestUrl && <span className="mono block break-all text-muted-foreground">{e.record.requestUrl}</span>}
              {e.record.sha256 && <span className="mono block break-all text-muted-foreground">SHA-256 {e.record.sha256}</span>}
            </li>
          ) : (
            <li key={e.id} className="border-l-2 border-border pl-2">
              <span className="font-medium">{ACTION_LABELS[e.action]}</span> · {utc(e.at)} · {e.detail}
            </li>
          ),
        )}
      </ol>
      {!all && entries.length > 30 && (
        <Button size="sm" variant="outline" className="mt-2" onClick={() => setAll(true)}>
          Tout afficher ({entries.length})
        </Button>
      )}
    </details>
  );
}

function ScratchCard({ scratch }: { scratch: Project }) {
  const [num, setNum] = useState("");
  const [title, setTitle] = useState("");
  const [confirm, setConfirm] = useState(false);
  return (
    <Card>
      <CardTitle>Consultation libre en cours</CardTitle>
      <p className="mb-3 text-xs text-muted-foreground">
        {scratch.addresses.length} adresse(s) consultée(s) hors dossier. Vous pouvez les enregistrer comme dossier (journal conservé).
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
        <ExportPanel project={scratch} />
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

function CreateCard() {
  const [num, setNum] = useState("");
  const [title, setTitle] = useState("");
  return (
    <Card>
      <CardTitle>Nouveau dossier</CardTitle>
      <form
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!num.trim() || !title.trim()) return;
          await createProject(num, title);
          setNum("");
          setTitle("");
          window.scrollTo(0, 0);
        }}
      >
        <Input placeholder="N° de procédure (texte libre)" value={num} onChange={(e) => setNum(e.target.value)} maxLength={200} required />
        <Input placeholder="Intitulé" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={500} required />
        <Button type="submit">Créer et ouvrir</Button>
      </form>
    </Card>
  );
}

function ImportCard() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; report?: IntegrityReport } | null>(null);
  return (
    <Card>
      <CardTitle>Reprendre un dossier exporté</CardTitle>
      <p className="mb-2 text-xs text-muted-foreground">Choisissez un fichier « traceur_….json » (depuis ce téléphone, un ordinateur ou une clé).</p>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border file:border-border file:bg-background file:px-3"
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
        </div>
      )}
    </Card>
  );
}
