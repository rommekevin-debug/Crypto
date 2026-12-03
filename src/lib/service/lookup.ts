import "server-only";
import type { AuditRecord } from "@/lib/audit/record";
import { detectAddress } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { ConsultationCollector } from "@/lib/http/collector";
import { ValidationError } from "@/lib/http/errors";
import { createHttpGetter } from "@/lib/http/fetcher";
import { findLabels, type KnownLabel } from "@/lib/labels/lookup";
import { getProvider, isChainEnabled } from "@/lib/providers/registry";
import type { AddressSummary, AssetOption } from "@/lib/providers/types";
import { collectFiltered, type FilteredResult } from "./filter";
import type { TransfersInput } from "./schemas";

export type { KnownLabel };

/** Enveloppe commune : le résultat + les consultations signées + (option) les réponses brutes. */
export interface WithAudit<T> {
  result: T;
  consultations: AuditRecord[];
  raw: Record<string, string>;
}

function context(rawAddress: string) {
  const d = detectAddress(rawAddress);
  if (!d.ok) throw new ValidationError(d.error);
  if (!isChainEnabled(d.chain)) {
    throw new ValidationError(`Adresse ${d.chain} reconnue, mais cette blockchain n'est pas encore prise en charge (source désactivée).`);
  }
  const collector = new ConsultationCollector(getEnv().APP_SECRET);
  const { provider, queue, headers, isRateLimited } = getProvider(d.chain);
  const http = createHttpGetter({
    cache: collector.cache(),
    audit: collector.audit(),
    queue,
    headers,
    isRateLimited,
    source: provider.sourceName,
    chain: d.chain,
  });
  return { detected: d, provider, http, collector };
}

function wrap<T>(result: T, collector: ConsultationCollector, includeRaw: boolean): WithAudit<T> {
  return { result, consultations: collector.records, raw: includeRaw ? collector.raw : {} };
}

export interface AddressSheet {
  summary: AddressSummary;
  kind: string;
  labels: KnownLabel[];
  assets: AssetOption[];
  source: string;
}

export async function getAddressSheet(rawAddress: string, includeRaw: boolean): Promise<WithAudit<AddressSheet>> {
  const { detected, provider, http, collector } = context(rawAddress);
  const summary = await provider.getAddressSummary(detected.address, http);
  const labels = findLabels(detected.chain, detected.address);
  return wrap({ summary, kind: detected.kind, labels, assets: provider.assets, source: provider.sourceName }, collector, includeRaw);
}

/** Étiquette résumée d'une contrepartie (liste des transactions). */
export type LabelBrief = Pick<KnownLabel, "label" | "category" | "certainty" | "source" | "provenanceVerified">;

export type TransfersResult = FilteredResult & {
  chain: Chain;
  address: string;
  /** Étiquettes connues des contreparties affichées (adresse → étiquettes). */
  counterpartyLabels: Record<string, LabelBrief[]>;
};

export async function getTransfers(input: TransfersInput): Promise<WithAudit<TransfersResult>> {
  const { detected, provider, http, collector } = context(input.address);
  if (!provider.assets.some((a) => a.id === input.asset)) throw new ValidationError("Actif non proposé pour cette blockchain.");
  if (input.from && input.to && input.from > input.to) throw new ValidationError("La date de début est postérieure à la date de fin.");
  const r = await collectFiltered(
    (cursor) => provider.getTransfers(detected.address, { asset: input.asset, cursor }, http),
    input.cursor,
    { from: input.from, to: input.to, minAmount: input.minAmount },
    { wanted: 25, maxPages: 4 },
  );
  const counterpartyLabels: Record<string, LabelBrief[]> = {};
  for (const cp of new Set(r.items.flatMap((t) => t.counterparties))) {
    const labels = findLabels(detected.chain, cp);
    if (labels.length) {
      counterpartyLabels[cp] = labels.map(({ label, category, certainty, source, provenanceVerified }) => ({ label, category, certainty, source, provenanceVerified }));
    }
  }
  return wrap({ ...r, chain: detected.chain, address: detected.address, counterpartyLabels }, collector, input.archiveRaw);
}
