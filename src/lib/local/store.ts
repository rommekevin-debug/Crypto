import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type { AuditRecord } from "@/lib/audit/record";
import type { Chain } from "@/lib/chains/types";
import { idbAll, idbDelete, idbGet, idbKeys, idbPut, idbPutMany } from "./idb";
import {
  type DossierLabel,
  type Highlight,
  type ProjectAddress,
  type Flow,
  EXPORT_FORMAT,
  type ExportFile,
  exportFileName,
  exportFileSchema,
  type JournalEntry,
  NOTICE,
  type Project,
  projectSchema,
  type SeenTransfer,
  signedShas,
} from "./model";

/**
 * Dossiers enregistrés dans le téléphone (IndexedDB) :
 * - un dossier « actif » reçoit les consultations ;
 * - sans dossier actif, les consultations vont dans « Consultation libre », convertible en dossier.
 * Le fichier exporté est la sauvegarde durable (le navigateur peut effacer ses données).
 */

export const CHANGE_EVENT = "traceur:projets";
const ACTIVE_KEY = "active";
const SCRATCH_KEY = "scratch";

const sha = (s: string) => bytesToHex(sha256(utf8ToBytes(s)));
const nowIso = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** File d'écriture unique : évite qu'une fiche et une liste chargées en parallèle ne s'écrasent. */
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const p = queue.then(fn);
  queue = p.catch(() => undefined);
  return p;
}

/* ---------------------------- Lecture ---------------------------- */

/** Complète un dossier enregistré par une version antérieure du site (champs ajoutés depuis). */
function upgrade(p: Project): Project {
  p.flows ??= [];
  p.positions ??= {};
  p.seen ??= [];
  for (const a of p.addresses) a.labels ??= [];
  return p;
}

export async function getProject(id: string): Promise<Project | null> {
  const p = await idbGet<Project>("projects", id);
  return p ? upgrade(p) : null;
}

export async function listProjects(): Promise<Project[]> {
  const all = (await idbAll<Project>("projects")).map(upgrade);
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getActiveId(): Promise<string | null> {
  return (await idbGet<string>("meta", ACTIVE_KEY)) ?? null;
}

export async function getActiveProject(): Promise<Project | null> {
  const id = await getActiveId();
  return id ? getProject(id) : null;
}

export async function getScratch(): Promise<Project | null> {
  const id = await idbGet<string>("meta", SCRATCH_KEY);
  return id ? getProject(id) : null;
}

/* ---------------------------- Écriture ---------------------------- */

async function save(p: Project) {
  p.updatedAt = nowIso();
  await idbPut("projects", p.id, p);
}

function localEntry(
  action: Extract<JournalEntry, { type: "local" }>["action"],
  detail: string,
  address: string | null = null,
  refs: string[] = [],
): JournalEntry {
  return { type: "local", id: uuid(), at: nowIso(), action, address, detail, refs };
}

function blank(kind: Project["kind"], procedureNumber: string, title: string): Project {
  const t = nowIso();
  return {
    id: uuid(),
    kind,
    procedureNumber,
    title,
    createdAt: t,
    updatedAt: t,
    addresses: [],
    journal: [],
    flows: [],
    positions: {},
    seen: [],
  };
}

export function createProject(procedureNumber: string, title: string): Promise<Project> {
  return serial(async () => {
    const p = blank("dossier", procedureNumber.trim(), title.trim());
    p.journal.push(localEntry("creation", `Création du dossier ${p.procedureNumber} — ${p.title}`));
    await save(p);
    await idbPut("meta", ACTIVE_KEY, p.id);
    notify();
    return p;
  });
}

export function setActive(id: string | null): Promise<void> {
  return serial(async () => {
    if (id) await idbPut("meta", ACTIVE_KEY, id);
    else await idbDelete("meta", ACTIVE_KEY);
    notify();
  });
}

/** Dossier qui reçoit les consultations : le dossier actif, sinon la consultation libre (créée au besoin). */
async function working(): Promise<Project> {
  const active = await getActiveProject();
  if (active) return active;
  const scratch = await getScratch();
  if (scratch) return scratch;
  const p = blank("libre", "", "Consultation libre");
  await idbPut("meta", SCRATCH_KEY, p.id);
  await save(p);
  return p;
}

/** Les consultations de transaction (référence « tx:… ») figurent au journal, pas dans la liste des adresses. */
export const isTxRef = (address: string) => address.startsWith("tx:");

function touchAddress(p: Project, chain: Chain, address: string, at: string) {
  if (isTxRef(address)) return;
  const a = p.addresses.find((x) => x.chain === chain && x.address === address);
  if (a) {
    a.lastConsultedAt = at;
    a.consultations++;
  } else {
    p.addresses.push({
      chain,
      address,
      firstConsultedAt: at,
      lastConsultedAt: at,
      consultations: 1,
      note: "",
      certainty: "etabli",
      labels: [],
      watch: null,
      highlight: null,
    });
  }
}

/** Enregistre les consultations signées renvoyées par le serveur, et les réponses brutes. */
export function recordConsultations(records: AuditRecord[], raw: Record<string, string>): Promise<Project> {
  return serial(async () => {
    // Les réponses brutes ne sont conservées que si leur empreinte est exacte.
    await idbPutMany(
      "raw",
      Object.entries(raw).filter(([h, text]) => sha(text) === h),
    );
    const p = await working();
    const seen = new Set<string>();
    for (const r of records) {
      p.journal.push({ type: "signed", record: r });
      if (r.chain && r.address && !seen.has(r.address)) {
        seen.add(r.address);
        touchAddress(p, r.chain, r.address, r.at);
      }
    }
    await save(p);
    notify();
    return p;
  });
}

/** Une réponse resservie par le cache du téléphone est aussi inscrite au journal, avec renvoi aux consultations d'origine. */
export function recordCacheHit(chain: Chain, address: string, refs: string[], detail: string): Promise<void> {
  return serial(async () => {
    const p = await working();
    p.journal.push(localEntry("cache-local", detail, address, refs));
    touchAddress(p, chain, address, nowIso());
    await save(p);
    notify();
  });
}

/** Adresse du dossier, créée si besoin (adresse apparue dans le graphe sans avoir été consultée). */
function ensureAddress(p: Project, chain: Chain, address: string): ProjectAddress {
  let a = p.addresses.find((x) => x.chain === chain && x.address === address);
  if (!a) {
    const t = nowIso();
    a = {
      chain,
      address,
      firstConsultedAt: t,
      lastConsultedAt: t,
      consultations: 0,
      note: "",
      certainty: "etabli",
      labels: [],
      watch: null,
      highlight: null,
    };
    p.addresses.push(a);
  }
  return a;
}

export function updateAddressNote(projectId: string, chain: Chain, address: string, note: string): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    const a = ensureAddress(p, chain, address);
    if (a.note === note) return;
    a.note = note.slice(0, 20000);
    await save(p);
    notify();
  });
}

/** Couleur de mise en évidence d'une adresse dans le graphe (null : aucune). */
export function setAddressHighlight(
  projectId: string,
  chain: Chain,
  address: string,
  highlight: Highlight | null,
): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    ensureAddress(p, chain, address).highlight = highlight;
    await save(p);
    notify();
  });
}

/** Retire du graphe une adresse et tous les flux qui la touchent (les consultations et le journal restent). */
export function removeAddressFromGraph(projectId: string, chain: Chain, address: string): Promise<Flow[]> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return [];
    const gone = p.flows.filter((f) => f.chain === chain && (f.from === address || f.to === address));
    if (!gone.length) return [];
    p.flows = p.flows.filter((f) => !gone.includes(f));
    p.journal.push(localEntry("flux-retrait", `Adresse retirée du graphe avec ses ${gone.length} flux`, address));
    await save(p);
    notify();
    return gone;
  });
}

/**
 * Annulation d'un retrait (« Annuler » du message en bas d'écran) : les flux retirés reviennent tels quels.
 * Le retrait et son annulation restent tous deux inscrits au journal.
 */
export function restoreFlows(projectId: string, flows: Flow[]): Promise<number> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p || !flows.length) return 0;
    const have = new Set(p.flows.map((f) => f.id));
    const back = flows.filter((f) => !have.has(f.id));
    if (!back.length) return 0;
    p.flows.push(...back);
    p.journal.push(localEntry("flux-ajout", `Retrait annulé : ${back.length} flux remis dans le graphe`, back[0].from));
    await save(p);
    notify();
    return back.length;
  });
}

/** Ajoute une étiquette à une adresse du dossier en cours (dossier ouvert, sinon consultation libre). */
export function addAddressLabel(
  chain: Chain,
  address: string,
  input: Omit<DossierLabel, "id" | "at">,
): Promise<DossierLabel> {
  return serial(async () => {
    const p = await working();
    let a = p.addresses.find((x) => x.chain === chain && x.address === address);
    if (!a) {
      const t = nowIso();
      a = {
        chain,
        address,
        firstConsultedAt: t,
        lastConsultedAt: t,
        consultations: 0,
        note: "",
        certainty: "etabli",
        labels: [],
        watch: null,
        highlight: null,
      };
      p.addresses.push(a);
    }
    const l: DossierLabel = {
      ...input,
      label: input.label.trim(),
      basis: input.basis.trim(),
      id: uuid(),
      at: nowIso(),
    };
    a.labels.push(l);
    p.journal.push(
      localEntry(
        "etiquette-ajout",
        `Étiquette « ${l.label} » (${l.category}, ${l.certainty})${l.basis ? ` — fondement : ${l.basis}` : ""}${l.fromSource ? ` — reprise de : ${l.fromSource}` : ""}`,
        address,
      ),
    );
    await save(p);
    notify();
    return l;
  });
}

export function removeAddressLabel(projectId: string, chain: Chain, address: string, labelId: string): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    const a = p?.addresses.find((x) => x.chain === chain && x.address === address);
    const l = a?.labels.find((x) => x.id === labelId);
    if (!p || !a || !l) return;
    a.labels = a.labels.filter((x) => x.id !== labelId);
    p.journal.push(localEntry("etiquette-retrait", `Étiquette retirée : « ${l.label} » (${l.certainty})`, address));
    await save(p);
    notify();
  });
}

/* ------------------------- Surveillance ------------------------- */

/** Active ou arrête la surveillance d'une adresse dans le dossier en cours. */
export function setWatch(chain: Chain, address: string, on: boolean): Promise<void> {
  return serial(async () => {
    const p = await working();
    let a = p.addresses.find((x) => x.chain === chain && x.address === address);
    if (!a) {
      const t = nowIso();
      a = {
        chain,
        address,
        firstConsultedAt: t,
        lastConsultedAt: t,
        consultations: 0,
        note: "",
        certainty: "etabli",
        labels: [],
        watch: null,
        highlight: null,
      };
      p.addresses.push(a);
    }
    if (on === !!a.watch) return;
    a.watch = on ? { since: nowIso(), checkedAt: null, fingerprint: null, alert: null } : null;
    p.journal.push(
      localEntry(
        "surveillance",
        on ? "Surveillance de l'adresse activée" : "Surveillance de l'adresse arrêtée",
        address,
      ),
    );
    await save(p);
    notify();
  });
}

/**
 * Arrête la surveillance d'une adresse dans un dossier donné (tableau de bord « Surveillance », qui liste tous les
 * dossiers). Rend l'état arrêté, pour pouvoir l'annuler avec restoreWatch.
 */
export function stopWatch(projectId: string, chain: Chain, address: string): Promise<ProjectAddress["watch"]> {
  return serial(async () => {
    const p = await getProject(projectId);
    const a = p?.addresses.find((x) => x.chain === chain && x.address === address);
    if (!p || !a?.watch) return null;
    const was = a.watch;
    a.watch = null;
    p.journal.push(localEntry("surveillance", "Surveillance de l'adresse arrêtée", address));
    await save(p);
    notify();
    return was;
  });
}

/** Annule stopWatch : la surveillance reprend avec son état d'avant (date de début, dernier contrôle, alerte). */
export function restoreWatch(
  projectId: string,
  chain: Chain,
  address: string,
  watch: NonNullable<ProjectAddress["watch"]>,
): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    const a = p?.addresses.find((x) => x.chain === chain && x.address === address);
    if (!p || !a || a.watch) return;
    a.watch = watch;
    p.journal.push(localEntry("surveillance", "Surveillance de l'adresse reprise (annulation)", address));
    await save(p);
    notify();
  });
}

/** Enregistre le résultat d'un contrôle ; une alerte est posée si l'état a changé depuis le contrôle précédent. */
export function recordWatchCheck(
  projectId: string,
  chain: Chain,
  address: string,
  fingerprint: string,
  change: string | null,
): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    const a = p?.addresses.find((x) => x.chain === chain && x.address === address);
    if (!p || !a?.watch) return;
    a.watch = { ...a.watch, checkedAt: nowIso(), fingerprint, alert: change ?? a.watch.alert };
    if (change) p.journal.push(localEntry("surveillance", `Mouvement détecté : ${change}`, address));
    await save(p);
    notify();
  });
}

/** Efface l'alerte d'une seule adresse (vue « Surveillance »). */
export function clearWatchAlert(projectId: string, chain: Chain, address: string): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    const a = p?.addresses.find((x) => x.chain === chain && x.address === address);
    if (!p || !a?.watch?.alert) return;
    a.watch = { ...a.watch, alert: null };
    await save(p);
    notify();
  });
}

export function clearWatchAlerts(projectId: string): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    for (const a of p.addresses) if (a.watch?.alert) a.watch = { ...a.watch, alert: null };
    await save(p);
    notify();
  });
}

/* ---------------------------- Graphe ---------------------------- */

const flowKey = (f: Pick<Flow, "chain" | "txid" | "from" | "to" | "asset" | "kind">) =>
  `${f.kind}|${f.chain}|${f.txid ?? ""}|${f.from}|${f.to}|${f.asset ?? ""}`;

export type FlowInput = Omit<Flow, "id" | "addedAt" | "note" | "contract" | "highlight"> & {
  note?: string;
  contract?: string | null;
  highlight?: boolean;
};

/** Ajoute des flux au dossier en cours (sans doublon). Renvoie le nombre de flux réellement ajoutés. */
export function addFlows(inputs: FlowInput[]): Promise<number> {
  return serial(async () => {
    const p = await working();
    const existing = new Set(p.flows.map(flowKey));
    let added = 0;
    for (const f of inputs) {
      if (existing.has(flowKey(f))) continue;
      existing.add(flowKey(f));
      p.flows.push({
        ...f,
        contract: f.contract ?? null,
        note: f.note ?? "",
        highlight: f.highlight ?? false,
        id: uuid(),
        addedAt: nowIso(),
      });
      added++;
      p.journal.push(
        localEntry(
          "flux-ajout",
          f.kind === "lien"
            ? `Lien ajouté au graphe : ${f.from} → ${f.to} (${f.certainty})${f.note ? ` — ${f.note}` : ""}`
            : `Flux ajouté au graphe : ${f.from} → ${f.to}, transaction ${f.txid} (${f.certainty})`,
          f.from,
        ),
      );
    }
    if (added) {
      await save(p);
      notify();
    }
    return added;
  });
}

export function updateFlow(
  projectId: string,
  flowId: string,
  patch: Partial<Pick<Flow, "certainty" | "note" | "highlight">>,
): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    const f = p?.flows.find((x) => x.id === flowId);
    if (!p || !f) return;
    const changes: string[] = [];
    if (patch.certainty && patch.certainty !== f.certainty) {
      changes.push(`certitude ${f.certainty} → ${patch.certainty}`);
      f.certainty = patch.certainty;
    }
    if (patch.note !== undefined && patch.note !== f.note) {
      changes.push("note modifiée");
      f.note = patch.note.slice(0, 20000);
    }
    if (patch.highlight !== undefined && patch.highlight !== f.highlight) {
      changes.push(patch.highlight ? "mis en évidence" : "mise en évidence retirée");
      f.highlight = patch.highlight;
    }
    if (!changes.length) return;
    p.journal.push(
      localEntry(
        "flux-modif",
        `Flux ${f.from} → ${f.to}${f.txid ? ` (transaction ${f.txid})` : ""} : ${changes.join(", ")}`,
        f.from,
      ),
    );
    await save(p);
    notify();
  });
}

export function removeFlow(projectId: string, flowId: string): Promise<Flow | null> {
  return serial(async () => {
    const p = await getProject(projectId);
    const f = p?.flows.find((x) => x.id === flowId);
    if (!p || !f) return null;
    p.flows = p.flows.filter((x) => x.id !== flowId);
    p.journal.push(
      localEntry(
        "flux-retrait",
        `Flux retiré du graphe : ${f.from} → ${f.to}${f.txid ? ` (transaction ${f.txid})` : ""}`,
        f.from,
      ),
    );
    await save(p);
    notify();
    return f;
  });
}

/** Mémorise la position des adresses déplacées dans le graphe (sans entrée au journal). */
export function savePositions(projectId: string, positions: Record<string, { x: number; y: number }>): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    p.positions = { ...p.positions, ...positions };
    await save(p);
    notify();
  });
}

const seenKey = (t: Pick<SeenTransfer, "chain" | "viewed" | "txid" | "asset" | "contract" | "direction">) =>
  `${t.chain}|${t.viewed}|${t.txid}|${t.asset}|${t.contract ?? ""}|${t.direction}`;

export type SeenInput = Omit<SeenTransfer, "firstSeenAt">;

/** Mémorise les transactions affichées (sans doublon) dans le dossier qui reçoit les consultations. */
export function recordSeen(items: SeenInput[]): Promise<number> {
  return serial(async () => {
    const p = await working();
    const known = new Set(p.seen.map(seenKey));
    const at = nowIso();
    let added = 0;
    for (const t of items) {
      const k = seenKey(t);
      if (known.has(k)) continue;
      known.add(k);
      p.seen.push({ ...t, firstSeenAt: at });
      added++;
    }
    if (added) {
      await save(p);
      notify();
    }
    return added;
  });
}

/** Inscrit au journal un export CSV ou PDF, avec l'empreinte horodatée et signée par le serveur. */
export function recordExport(projectId: string, record: AuditRecord): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    p.journal.push({ type: "signed", record });
    await save(p);
    notify();
  });
}

/** Efface les positions déplacées à la main : le graphe revient à la disposition automatique. */
export function resetPositions(projectId: string): Promise<void> {
  return serial(async () => {
    const p = await getProject(projectId);
    if (!p) return;
    p.positions = {};
    await save(p);
    notify();
  });
}

/** Transforme la consultation libre en dossier (le journal est conservé). */
export function convertScratch(procedureNumber: string, title: string): Promise<Project | null> {
  return serial(async () => {
    const p = await getScratch();
    if (!p) return null;
    p.kind = "dossier";
    p.procedureNumber = procedureNumber.trim();
    p.title = title.trim();
    p.journal.push(
      localEntry("conversion", `Consultation libre enregistrée comme dossier ${p.procedureNumber} — ${p.title}`),
    );
    await save(p);
    await idbDelete("meta", SCRATCH_KEY);
    await idbPut("meta", ACTIVE_KEY, p.id);
    notify();
    return p;
  });
}

/** Supprime les réponses brutes qui ne sont plus utilisées par aucun dossier. */
async function collectGarbage() {
  const used = new Set((await idbAll<Project>("projects")).flatMap(signedShas));
  for (const k of await idbKeys("raw")) if (!used.has(k)) await idbDelete("raw", k);
}

export function deleteProject(id: string): Promise<void> {
  return serial(async () => {
    await idbDelete("projects", id);
    if ((await getActiveId()) === id) await idbDelete("meta", ACTIVE_KEY);
    if ((await idbGet<string>("meta", SCRATCH_KEY)) === id) await idbDelete("meta", SCRATCH_KEY);
    await collectGarbage();
    notify();
  });
}

/* ---------------------------- Cache local ---------------------------- */

interface CacheEntry {
  expires: number;
  result: unknown;
  refs: string[];
}

export async function cacheGet(key: string): Promise<CacheEntry | null> {
  const e = await idbGet<CacheEntry>("cache", key);
  if (!e || e.expires < Date.now()) return null;
  return e;
}

export async function cachePut(key: string, result: unknown, refs: string[], ttlSeconds: number): Promise<void> {
  await idbPut("cache", key, { expires: Date.now() + ttlSeconds * 1000, result, refs } satisfies CacheEntry);
}

/* ---------------------------- Export / import ---------------------------- */

export interface ExportResult {
  filename: string;
  content: string;
  sha256: string;
  bytes: number;
}

/**
 * Construit le fichier du dossier (JSON), calcule son empreinte SHA-256, la fait horodater et signer
 * par le serveur, puis inscrit cet export au journal du dossier.
 */
export async function exportProject(
  id: string,
  signExport: (sha256: string, label: string) => Promise<AuditRecord>,
): Promise<ExportResult> {
  const p = await getProject(id);
  if (!p) throw new Error("Dossier introuvable.");
  const raw: Record<string, string> = {};
  for (const h of signedShas(p)) {
    const text = await idbGet<string>("raw", h);
    if (text !== undefined) raw[h] = text;
  }
  const at = new Date();
  const file: ExportFile = {
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: at.toISOString(),
    notice: NOTICE,
    project: p,
    raw,
  };
  const content = JSON.stringify(file);
  const digest = sha(content);
  const filename = exportFileName(p, at);
  const record = await signExport(digest, `Export du fichier ${filename}`);
  await serial(async () => {
    const fresh = await getProject(id);
    if (!fresh) return;
    fresh.journal.push({ type: "signed", record });
    await save(fresh);
    notify();
  });
  return { filename, content, sha256: digest, bytes: utf8ToBytes(content).length };
}

export interface IntegrityReport {
  signatures: { total: number; valid: number; invalid: number };
  raw: { expected: number; present: number; corrupted: number };
}

/** Vérifie un dossier : signatures (serveur) + empreinte de chaque réponse brute (local). */
export async function checkIntegrity(
  project: Project,
  raw: (h: string) => Promise<string | undefined>,
  verify: (records: AuditRecord[]) => Promise<{ total: number; valid: number }>,
): Promise<IntegrityReport> {
  const records = project.journal.flatMap((e) => (e.type === "signed" ? [e.record] : []));
  const v = records.length ? await verify(records) : { total: 0, valid: 0 };
  const shas = signedShas(project);
  let present = 0;
  let corrupted = 0;
  for (const h of shas) {
    const t = await raw(h);
    if (t === undefined) continue;
    present++;
    if (sha(t) !== h) corrupted++;
  }
  return {
    signatures: { total: v.total, valid: v.valid, invalid: v.total - v.valid },
    raw: { expected: shas.length, present, corrupted },
  };
}

export function verifyStoredProject(
  id: string,
  verify: (records: AuditRecord[]) => Promise<{ total: number; valid: number }>,
) {
  return getProject(id).then((p) => {
    if (!p) throw new Error("Dossier introuvable.");
    return checkIntegrity(p, (h) => idbGet<string>("raw", h), verify);
  });
}

export interface ImportResult {
  project: Project;
  fileSha256: string;
  report: IntegrityReport;
  renamed: boolean;
}

/** Importe un fichier de dossier : validation stricte, contrôle d'intégrité, puis enregistrement. */
export async function importProject(
  content: string,
  verify: (records: AuditRecord[]) => Promise<{ total: number; valid: number }>,
): Promise<ImportResult> {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    throw new Error("Ce fichier n'est pas un dossier Kryptoflux (JSON illisible).");
  }
  const parsed = exportFileSchema.safeParse(json);
  if (!parsed.success) throw new Error("Ce fichier n'est pas un dossier Kryptoflux valide (format inattendu).");
  const file = parsed.data;
  const project = projectSchema.parse(file.project);
  const fileSha256 = sha(content);
  const report = await checkIntegrity(project, async (h) => file.raw[h], verify);

  return serial(async () => {
    let renamed = false;
    if (await getProject(project.id)) {
      // Un dossier de même identifiant existe déjà : on importe une copie, sans rien écraser.
      project.id = uuid();
      project.title = `${project.title} (copie importée)`;
      renamed = true;
    }
    if (project.kind === "libre") project.kind = "dossier";
    project.journal.push(
      localEntry(
        "import",
        `Import du fichier (SHA-256 ${fileSha256}) — signatures valides : ${report.signatures.valid}/${report.signatures.total} ; réponses brutes altérées : ${report.raw.corrupted}`,
      ),
    );
    await idbPutMany(
      "raw",
      Object.entries(file.raw).filter(([h, t]) => sha(t) === h),
    );
    await save(project);
    notify();
    return { project, fileSha256, report, renamed };
  });
}

/** Clé de cache local d'un appel API (le paramètre d'archivage n'entre pas dans la clé). */
export function cacheKey(endpoint: string, body: Record<string, unknown>): string {
  const { archiveRaw: _ignored, ...rest } = body;
  void _ignored;
  return sha(`${endpoint}\n${JSON.stringify(rest, Object.keys(rest).sort())}`);
}
