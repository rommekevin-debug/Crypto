import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { detectAddress } from "@/lib/chains/detect";
import type { Chain } from "@/lib/chains/types";
import { ValidationError } from "@/lib/http/errors";
import { createHttpGetter } from "@/lib/http/fetcher";
import { getProvider, isChainEnabled } from "@/lib/providers/registry";
import type { AddressSummary, AssetOption } from "@/lib/providers/types";
import { assertDb, createSupabaseServer, requireUser } from "@/lib/supabase/server";
import { supabaseAudit, supabaseCache } from "@/lib/supabase/store";
import { collectFiltered, type FilteredResult } from "./filter";
import type { TransfersInput } from "./schemas";

export interface KnownLabel {
  label: string;
  category: string;
  source: string;
  sourceRef: string | null;
  certainty: "etabli" | "probable" | "hypothese";
  importedAt: string;
  provenanceVerified: boolean;
}

async function context(rawAddress: string) {
  const d = detectAddress(rawAddress);
  if (!d.ok) throw new ValidationError(d.error);
  if (!isChainEnabled(d.chain)) {
    throw new ValidationError(`Adresse ${d.chain} reconnue, mais cette blockchain n'est pas encore prise en charge (prévue en phase 2).`);
  }
  const db = await createSupabaseServer();
  const user = await requireUser(db);
  const { provider, queue, headers } = getProvider(d.chain);
  const http = createHttpGetter({
    cache: supabaseCache(db, user.id),
    audit: supabaseAudit(db, user.id),
    queue,
    headers,
    source: provider.sourceName,
    chain: d.chain,
  });
  return { detected: d, db, provider, http };
}

async function knownLabels(db: SupabaseClient, chain: Chain, address: string): Promise<KnownLabel[]> {
  const { data, error } = await db
    .from("labels")
    .select("label, category, source, source_ref, certainty, imported_at, provenance_verified")
    .eq("chain", chain)
    .eq("address", address);
  assertDb(error);
  return (data ?? []).map((l) => ({
    label: l.label,
    category: l.category,
    source: l.source,
    sourceRef: l.source_ref,
    certainty: l.certainty,
    importedAt: l.imported_at,
    provenanceVerified: l.provenance_verified,
  }));
}

export interface AddressSheet {
  summary: AddressSummary;
  kind: string;
  labels: KnownLabel[];
  assets: AssetOption[];
  source: string;
}

export async function getAddressSheet(rawAddress: string): Promise<AddressSheet> {
  const { detected, db, provider, http } = await context(rawAddress);
  const [summary, labels] = await Promise.all([
    provider.getAddressSummary(detected.address, http),
    knownLabels(db, detected.chain, detected.address),
  ]);
  return { summary, kind: detected.kind, labels, assets: provider.assets, source: provider.sourceName };
}

export async function getTransfers(input: TransfersInput): Promise<FilteredResult & { chain: Chain; address: string }> {
  const { detected, provider, http } = await context(input.address);
  if (!provider.assets.some((a) => a.id === input.asset)) throw new ValidationError("Actif non proposé pour cette blockchain.");
  if (input.from && input.to && input.from > input.to) throw new ValidationError("La date de début est postérieure à la date de fin.");
  const r = await collectFiltered(
    (cursor) => provider.getTransfers(detected.address, { asset: input.asset, cursor }, http),
    input.cursor,
    { from: input.from, to: input.to, minAmount: input.minAmount },
    { wanted: 25, maxPages: 4 },
  );
  return { ...r, chain: detected.chain, address: detected.address };
}
