"use client";

import type { AuditRecord } from "@/lib/audit/record";
import { postJson } from "@/lib/ui/api";

export interface Deliverable {
  filename: string;
  content: string | Uint8Array<ArrayBuffer>;
  mime?: string;
}

/** Fait horodater et signer par le serveur l'empreinte d'un fichier exporté. */
export async function signExport(sha256: string, label: string): Promise<AuditRecord> {
  const r = await postJson<AuditRecord>("/api/journal/signer-export", { sha256, label });
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

export function download(e: Deliverable) {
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

/** Feuille de partage du téléphone si disponible (envoi par messagerie, enregistrement dans Fichiers…). */
export async function share(e: Deliverable): Promise<boolean> {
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

/** Partage, à défaut téléchargement. */
export async function deliver(e: Deliverable) {
  if (!(await share(e))) download(e);
}
