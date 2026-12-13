"use client";

import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type { AuditRecord } from "@/lib/audit/record";
import type { KnownLabel } from "@/lib/labels/lookup";
import { exportFileName } from "@/lib/local/model";
import { getProject, recordExport } from "@/lib/local/store";
import { postJson } from "@/lib/ui/api";
import { buildTransfersCsv } from "./csv";
import { buildGraphPdf, buildReport } from "./report";
import { fetchPrices } from "@/lib/prices/client";
import { type PriceTable, priceRequests } from "@/lib/prices/pairs";

export interface ExportedFile {
  filename: string;
  content: string | Uint8Array<ArrayBuffer>;
  mime: string;
  sha256: string;
  bytes: number;
}

/** Étiquettes publiques de toutes les adresses du dossier (recherche locale sur le serveur, par lots). */
async function publicLabelsFor(items: { chain: string; address: string }[]): Promise<Record<string, KnownLabel[]>> {
  const out: Record<string, KnownLabel[]> = {};
  for (let i = 0; i < items.length; i += 1000) {
    const r = await postJson<Record<string, KnownLabel[]>>("/api/etiquettes", { items: items.slice(i, i + 1000) });
    if (!r.ok) throw new Error(`Étiquettes publiques indisponibles : ${r.error}`);
    Object.assign(out, r.data);
  }
  return out;
}

/**
 * Produit l'export CSV ou PDF d'un dossier, calcule l'empreinte SHA-256 du fichier, la fait horodater
 * et signer par le serveur, et l'inscrit au journal du dossier.
 */
export async function exportAs(
  projectId: string,
  kind: "csv" | "pdf" | "graphe",
  signExport: (sha256: string, label: string) => Promise<AuditRecord>,
): Promise<ExportedFile> {
  const p = await getProject(projectId);
  if (!p) throw new Error("Dossier introuvable.");
  const at = new Date();
  const filename =
    kind === "graphe"
      ? exportFileName(p, at, "pdf").replace(/^kryptoflux_/, "kryptoflux_graphe_")
      : exportFileName(p, at, kind);
  let bytes: Uint8Array<ArrayBuffer>;
  let mime: string;
  // Cours en euros (facultatif : l'export se fait même si la source des cours est indisponible).
  let prices: PriceTable | undefined;
  try {
    prices = await fetchPrices(priceRequests([...p.seen, ...p.flows]));
  } catch {
    prices = undefined;
  }
  if (kind === "csv") {
    bytes = utf8ToBytes(buildTransfersCsv(p, prices)) as Uint8Array<ArrayBuffer>;
    mime = "text/csv;charset=utf-8";
  } else {
    const seen = new Map<string, { chain: string; address: string }>();
    for (const a of p.addresses) seen.set(`${a.chain}:${a.address}`, a);
    for (const f of p.flows)
      for (const address of [f.from, f.to]) seen.set(`${f.chain}:${address}`, { chain: f.chain, address });
    const publicLabels = await publicLabelsFor([...seen.values()]);
    const input = { project: p, publicLabels, generatedAt: at, prices };
    bytes = (kind === "graphe" ? buildGraphPdf(input) : buildReport(input)) as Uint8Array<ArrayBuffer>;
    mime = "application/pdf";
  }
  const digest = bytesToHex(sha256(bytes));
  const record = await signExport(
    digest,
    `Export ${kind === "graphe" ? "PDF du graphe" : kind.toUpperCase()} du fichier ${filename}`,
  );
  await recordExport(projectId, record);
  return { filename, content: bytes, mime, sha256: digest, bytes: bytes.length };
}
