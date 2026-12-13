import "server-only";
import type { AuditRecord } from "@/lib/audit/record";
import { detectAddress, detectTxid } from "@/lib/chains/detect";
import { type Chain, EVM_CHAINS, type EvmChain } from "@/lib/chains/types";
import { getEnv } from "@/lib/env";
import { ConsultationCollector } from "@/lib/http/collector";
import { AppError, ValidationError } from "@/lib/http/errors";
import { createHttpGetter } from "@/lib/http/fetcher";
import { ProviderQueue } from "@/lib/http/ratelimit";
import { getMoneroTransaction, MONERO_SOURCE, type MoneroTx } from "@/lib/providers/monero";
import { findCommunityLabels } from "@/lib/labels/community-lookup";
import { findLabels, type KnownLabel } from "@/lib/labels/lookup";
import { findPlatformLabels } from "@/lib/platforms/lookup";
import { chainDisabledReason, getProvider } from "@/lib/providers/registry";
import type { AddressSummary, AssetAmount, AssetOption, Transfer, TransferPage, TxDetail } from "@/lib/providers/types";
import { collectFiltered, type FilteredResult } from "./filter";
import type { TransfersInput } from "./schemas";

export type { KnownLabel };

/** Enveloppe commune : le résultat + les consultations signées + (option) les réponses brutes. */
export interface WithAudit<T> {
  result: T;
  consultations: AuditRecord[];
  raw: Record<string, string>;
}

function chainContext(chain: Chain, collector = new ConsultationCollector(getEnv().APP_SECRET)) {
  const disabled = chainDisabledReason(chain);
  if (disabled) throw new ValidationError(disabled);
  const { provider, queue, headers, isRateLimited, secrets } = getProvider(chain);
  const http = createHttpGetter({
    cache: collector.cache(),
    audit: collector.audit(),
    queue,
    headers,
    isRateLimited,
    secrets,
    source: provider.sourceName,
    chain,
  });
  return { provider, http, collector };
}

function context(rawAddress: string) {
  const d = detectAddress(rawAddress);
  if (!d.ok) throw new ValidationError(d.error);
  return { detected: d, ...chainContext(d.chain) };
}

/** Transaction par identifiant : essaie chaque réseau candidat jusqu'à la trouver. */
export interface TransactionResult {
  tx: TxDetail | null;
  tried: Chain[];
  /** Étiquettes connues des adresses de la transaction. */
  labels: Record<string, LabelBrief[]>;
  /** Transaction trouvée sur Monero (données publiques seulement) ; null sinon. */
  monero: MoneroTx | null;
  /** true : Monero a aussi été interrogé. */
  triedMonero: boolean;
  /** Réseaux non vérifiés : source indisponible ou limite atteinte. */
  unavailable: Chain[];
  moneroUnavailable?: boolean;
}

const moneroQueue = new ProviderQueue(1000);

function moneroHttp(collector: ConsultationCollector) {
  return createHttpGetter({
    cache: collector.cache(),
    audit: collector.audit(),
    queue: moneroQueue,
    source: MONERO_SOURCE,
    chain: null,
  });
}

export async function getTransaction(rawTxid: string, includeRaw: boolean): Promise<WithAudit<TransactionResult>> {
  const d = detectTxid(rawTxid);
  if (!d)
    throw new ValidationError(
      "Identifiant de transaction non reconnu : 64 caractères hexadécimaux (précédés de 0x pour Ethereum et les réseaux compatibles), ou signature Solana de 87 ou 88 caractères.",
    );
  if (!d.ok) throw new ValidationError(d.error);
  const collector = new ConsultationCollector(getEnv().APP_SECRET);
  const tried: Chain[] = [];
  const unavailable: Chain[] = [];
  const multi = d.candidates.length > 1 || d.monero;
  for (const chain of d.candidates) {
    if (chainDisabledReason(chain) && multi) continue;
    const { provider, http } = chainContext(chain, collector);
    if (!provider.getTransaction) continue;
    let tx: TxDetail | null;
    try {
      tx = await provider.getTransaction(d.txid, http);
    } catch (e) {
      // Recherche sur plusieurs réseaux : une source indisponible n'arrête pas les autres essais.
      if (!multi) throw e;
      unavailable.push(chain);
      continue;
    }
    tried.push(chain);
    if (tx) {
      const addrs = new Set<string>();
      for (const m of tx.movements) for (const a of [m.from, m.to]) if (a) addrs.add(a);
      for (const io of [...(tx.btc?.inputs ?? []), ...(tx.btc?.outputs ?? [])]) if (io.address) addrs.add(io.address);
      const found = (await labelsFor(chain, addrs)).labels;
      const labels: Record<string, LabelBrief[]> = {};
      for (const [a, l] of Object.entries(found)) labels[a] = l.map(brief);
      return wrap({ tx, tried, unavailable, labels, monero: null, triedMonero: false }, collector, includeRaw);
    }
  }
  if (d.monero) {
    try {
      const monero = await getMoneroTransaction(d.txid, moneroHttp(collector));
      return wrap({ tx: null, tried, unavailable, labels: {}, monero, triedMonero: true }, collector, includeRaw);
    } catch (e) {
      if (!tried.length && !unavailable.length) throw e;
      return wrap(
        { tx: null, tried, unavailable, labels: {}, monero: null, triedMonero: false, moneroUnavailable: true },
        collector,
        includeRaw,
      );
    }
  }
  return wrap({ tx: null, tried, unavailable, labels: {}, monero: null, triedMonero: false }, collector, includeRaw);
}

function wrap<T>(result: T, collector: ConsultationCollector, includeRaw: boolean): WithAudit<T> {
  return { result, consultations: collector.records, raw: includeRaw ? collector.raw : {} };
}

const rank = (l: Pick<KnownLabel, "category" | "provenanceVerified">) =>
  (l.category === "sanction" ? 0 : 2) + (l.provenanceVerified ? 0 : 1);

/**
 * Étiquettes embarquées (OFAC) + listes officielles des plateformes + grandes listes communautaires.
 * Quand une plateforme a elle-même publié l'adresse, les étiquettes « plateforme » non vérifiées
 * (listes communautaires) sont redondantes : retirées.
 */
export function mergeLabels<T extends Pick<KnownLabel, "category" | "provenanceVerified">>(
  official: T[],
  others: T[],
): T[] {
  const kept = official.length ? others.filter((l) => !(l.category === "plateforme" && !l.provenanceVerified)) : others;
  return [...official, ...kept].sort((a, b) => rank(a) - rank(b));
}

export interface LabelsLookup {
  labels: Record<string, KnownLabel[]>;
  /** true : les listes officielles des plateformes n'ont pas pu être consultées. */
  platformsUnavailable: boolean;
  /** true : les listes communautaires n'ont pas pu être consultées. */
  communityUnavailable: boolean;
}

export async function labelsFor(chain: Chain, addresses: Iterable<string>): Promise<LabelsLookup> {
  const list = [...new Set(addresses)];
  const [p, c] = await Promise.all([findPlatformLabels(chain, list), findCommunityLabels(chain, list)]);
  const labels: Record<string, KnownLabel[]> = {};
  for (const a of list) {
    const l = mergeLabels(p.labels[a] ?? [], [...findLabels(chain, a), ...(c.labels[a] ?? [])]);
    if (l.length) labels[a] = l;
  }
  return { labels, platformsUnavailable: p.unavailable, communityUnavailable: c.unavailable };
}

const brief = ({ label, category, certainty, source, provenanceVerified }: KnownLabel): LabelBrief => ({
  label,
  category,
  certainty,
  source,
  provenanceVerified,
});

export interface AddressSheet {
  summary: AddressSummary;
  kind: string;
  labels: KnownLabel[];
  /** true : les listes officielles des plateformes n'ont pas pu être consultées. */
  platformsUnavailable: boolean;
  /** true : les listes communautaires n'ont pas pu être consultées. */
  communityUnavailable: boolean;
  assets: AssetOption[];
  source: string;
}

export async function getAddressSheet(rawAddress: string, includeRaw: boolean): Promise<WithAudit<AddressSheet>> {
  const { detected, provider, http, collector } = context(rawAddress);
  const [summary, found] = await Promise.all([
    provider.getAddressSummary(detected.address, http),
    labelsFor(detected.chain, [detected.address]),
  ]);
  const labels = found.labels[detected.address] ?? [];
  return wrap(
    {
      summary,
      kind: detected.kind,
      labels,
      platformsUnavailable: found.platformsUnavailable,
      communityUnavailable: found.communityUnavailable,
      assets: provider.assets,
      source: provider.sourceName,
    },
    collector,
    includeRaw,
  );
}

/** Résultat de l'analyse d'une adresse 0x sur un réseau compatible Ethereum. */
export type NetworkScanEntry =
  | { chain: EvmChain; status: "actif" | "vide"; balances: AssetAmount[]; txCount: number | null }
  | { chain: EvmChain; status: "indisponible" | "erreur"; reason: string };

/**
 * Une adresse 0x existe sur tous les réseaux compatibles Ethereum : on les interroge tous en parallèle
 * pour dire d'emblée où elle a servi. Un réseau non vérifiable est signalé, jamais compté comme vide.
 */
export async function scanEvmNetworks(
  rawAddress: string,
  includeRaw: boolean,
): Promise<WithAudit<{ address: string; networks: NetworkScanEntry[] }>> {
  const d = detectAddress(rawAddress);
  if (!d.ok) throw new ValidationError(d.error);
  if (d.kind !== "evm") throw new ValidationError("L'analyse multi-réseaux ne concerne que les adresses 0x.");
  const collector = new ConsultationCollector(getEnv().APP_SECRET);
  const networks = await Promise.all(
    EVM_CHAINS.map(async (chain): Promise<NetworkScanEntry> => {
      const disabled = chainDisabledReason(chain);
      if (disabled) return { chain, status: "indisponible", reason: disabled };
      const { provider, http } = chainContext(chain, collector);
      if (!provider.getActivity)
        return { chain, status: "indisponible", reason: "Analyse rapide non prise en charge par la source." };
      try {
        const a = await provider.getActivity(d.address, http);
        return { chain, status: a.active ? "actif" : "vide", balances: a.balances, txCount: a.txCount };
      } catch (e) {
        return {
          chain,
          status: "erreur",
          reason: e instanceof AppError ? e.message : "Source injoignable pour le moment.",
        };
      }
    }),
  );
  return wrap({ address: d.address, networks }, collector, includeRaw);
}

/** Étiquette résumée d'une contrepartie (liste des transactions). */
export type LabelBrief = Pick<KnownLabel, "label" | "category" | "certainty" | "source" | "provenanceVerified">;

export type TransfersResult = FilteredResult & {
  chain: Chain;
  address: string;
  /** Étiquettes connues des contreparties affichées (adresse → étiquettes). */
  counterpartyLabels: Record<string, LabelBrief[]>;
};

/** Événements de progression d'une lecture de transactions (affichés pendant le chargement). */
export type TransfersEvent =
  | { type: "progress"; page: number; maxPages: number; done: number; total: number }
  | { type: "page"; page: number; maxPages: number; items: Transfer[]; scannedItems: number };

export async function getTransfers(
  input: TransfersInput,
  onEvent?: (e: TransfersEvent) => void,
): Promise<WithAudit<TransfersResult>> {
  const { detected, provider, http, collector } = context(input.address);
  if (!provider.assets.some((a) => a.id === input.asset))
    throw new ValidationError("Actif non proposé pour cette blockchain.");
  if (input.from && input.to && input.from > input.to)
    throw new ValidationError("La date de début est postérieure à la date de fin.");
  const MAX_PAGES = 4;
  let page = 0; // pages déjà lues
  // Étiquettes de contreparties livrées par la source avec les transferts (Blockscout).
  const sourceTags: NonNullable<TransferPage["counterpartyTags"]> = {};
  const r = await collectFiltered(
    (cursor) =>
      provider
        .getTransfers(
          detected.address,
          {
            asset: input.asset,
            cursor,
            onProgress: onEvent
              ? (done, total) => onEvent({ type: "progress", page: page + 1, maxPages: MAX_PAGES, done, total })
              : undefined,
          },
          http,
        )
        .then((p) => {
          Object.assign(sourceTags, p.counterpartyTags ?? {});
          return p;
        }),
    input.cursor,
    { from: input.from, to: input.to, minAmount: input.minAmount },
    {
      wanted: 25,
      maxPages: MAX_PAGES,
      onPage: (p) => {
        page = p.page;
        onEvent?.({ type: "page", page: p.page, maxPages: p.maxPages, items: p.matched, scannedItems: p.scannedItems });
      },
    },
  );
  const counterpartyLabels: Record<string, LabelBrief[]> = {};
  const cps = new Set(r.items.flatMap((t) => t.counterparties));
  const found = (await labelsFor(detected.chain, cps)).labels;
  for (const cp of cps) {
    const all = (found[cp] ?? []).map(brief);
    const official = all.filter((l) => l.category === "plateforme" && l.provenanceVerified);
    const tags: LabelBrief[] = (sourceTags[cp] ?? []).map((t) => ({
      label: t.label,
      category: t.category,
      certainty: "probable",
      source: `${provider.sourceName} — étiquettes publiques`,
      provenanceVerified: false,
    }));
    const labels = mergeLabels(official, [...all.filter((l) => !official.includes(l)), ...tags]);
    if (labels.length) counterpartyLabels[cp] = labels;
  }
  return wrap(
    { ...r, chain: detected.chain, address: detected.address, counterpartyLabels },
    collector,
    input.archiveRaw,
  );
}
