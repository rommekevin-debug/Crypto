import { z } from "zod";
import { auditRecordSchema } from "@/lib/audit/record";
import { CHAINS } from "@/lib/chains/types";

/** Modèle d'un dossier enregistré dans le téléphone et exporté en fichier JSON. */

export const certaintySchema = z.enum(["etabli", "probable", "hypothese"]);

/** Étiquette posée par l'enquêteur dans son dossier (ou étiquette publique qu'il a reprise / validée). */
export const dossierLabelSchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1).max(300),
  category: z.enum([
    "sanction",
    "plateforme",
    "arnaque",
    "melangeur",
    "pont",
    "echange",
    "jeux",
    "victime",
    "suspect",
    "autre",
  ]),
  certainty: certaintySchema,
  /** Fondement : réquisition, procès-verbal, déduction… */
  basis: z.string().max(2000),
  /** Source publique d'origine si l'étiquette a été reprise d'une liste (sinon null). */
  fromSource: z.string().max(300).nullable(),
  at: z.string().datetime(),
});
export type DossierLabel = z.infer<typeof dossierLabelSchema>;

export const HIGHLIGHTS = ["rouge", "orange", "vert", "bleu", "violet"] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];

export const projectAddressSchema = z.object({
  chain: z.enum(CHAINS),
  address: z.string().max(120),
  firstConsultedAt: z.string().datetime(),
  lastConsultedAt: z.string().datetime(),
  consultations: z.number().int().min(0),
  note: z.string().max(20000).default(""),
  certainty: certaintySchema.default("etabli"),
  labels: z.array(dossierLabelSchema).max(200).default([]),
  /** Surveillance : empreinte de l'état de l'adresse au dernier contrôle, et alerte en attente. */
  watch: z
    .object({
      since: z.string().datetime(),
      checkedAt: z.string().datetime().nullable(),
      fingerprint: z.string().max(4000).nullable(),
      alert: z.string().max(1000).nullable(),
    })
    .nullable()
    .default(null),
  /** Mise en évidence dans le graphe (couleur choisie par l'enquêteur). */
  highlight: z.enum(HIGHLIGHTS).nullable().default(null),
});
export type ProjectAddress = z.infer<typeof projectAddressSchema>;

/** Entrée du journal : soit signée par le serveur, soit locale (non signée, ex. réponse resservie par le cache du téléphone). */
export const journalEntrySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("signed"), record: auditRecordSchema }),
  z.object({
    type: z.literal("local"),
    id: z.string().uuid(),
    at: z.string().datetime(),
    action: z.enum([
      "creation",
      "cache-local",
      "import",
      "conversion",
      "etiquette-ajout",
      "etiquette-retrait",
      "flux-ajout",
      "flux-modif",
      "flux-retrait",
      "surveillance",
    ]),
    address: z.string().max(120).nullable(),
    detail: z.string().max(2000),
    /** Identifiants des consultations signées d'origine (pour une réponse resservie par le cache). */
    refs: z.array(z.string().uuid()).max(500).default([]),
  }),
]);
export type JournalEntry = z.infer<typeof journalEntrySchema>;

/**
 * Flux du graphe : un transfert lu sur la blockchain (kind « transaction », Établi par défaut)
 * ou un lien posé par l'enquêteur sans transaction (kind « lien », Hypothèse par défaut).
 */
export const flowSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["transaction", "lien"]),
  chain: z.enum(CHAINS),
  from: z.string().max(120),
  to: z.string().max(120),
  txid: z.string().max(200).nullable(),
  asset: z.string().max(40).nullable(),
  /** Contrat du jeton (null : actif natif ou ancien flux) — sert à la valorisation en euros. */
  contract: z.string().max(120).nullable().default(null),
  raw: z.string().regex(/^\d+$/).nullable(),
  decimals: z.number().int().min(0).max(40).nullable(),
  time: z.string().datetime().nullable(),
  explorerUrl: z.string().max(500).nullable(),
  /** Précision sur le montant (ex. transaction Bitcoin à plusieurs entrées). */
  detail: z.string().max(500).default(""),
  certainty: certaintySchema,
  note: z.string().max(20000).default(""),
  /** Flux mis en évidence dans le graphe (trait épais). */
  highlight: z.boolean().default(false),
  addedAt: z.string().datetime(),
});
export type Flow = z.infer<typeof flowSchema>;

/** Transaction parcourue (affichée dans une liste) : base de l'export CSV et du rapport PDF. */
export const seenTransferSchema = z.object({
  chain: z.enum(CHAINS),
  /** Adresse dont on consultait la liste. */
  viewed: z.string().max(120),
  txid: z.string().max(200),
  time: z.string().datetime().nullable(),
  blockHeight: z.number().int().nullable(),
  status: z.enum(["confirmed", "pending", "failed"]),
  direction: z.enum(["in", "out", "self"]),
  asset: z.string().max(40),
  contract: z.string().max(120).nullable(),
  raw: z.string().regex(/^\d+$/),
  decimals: z.number().int().min(0).max(40),
  counterparties: z.array(z.string().max(120)).max(50),
  /** Nombre total de contreparties (la liste est limitée à 50). */
  counterpartyCount: z.number().int().min(0),
  /** Frais Bitcoin en satoshis (null pour les autres blockchains). */
  fee: z.string().regex(/^\d+$/).nullable(),
  explorerUrl: z.string().max(500),
  /** Tag de destination XRP, commentaire TON, part blindée Zcash… (affiché sous la ligne). */
  note: z.string().max(300).optional(),
  firstSeenAt: z.string().datetime(),
});
export type SeenTransfer = z.infer<typeof seenTransferSchema>;

export const projectSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["dossier", "libre"]),
  procedureNumber: z.string().max(200),
  title: z.string().max(500),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  addresses: z.array(projectAddressSchema).max(100000),
  journal: z.array(journalEntrySchema).max(500000),
  flows: z.array(flowSchema).max(20000).default([]),
  /** Positions des adresses dans le graphe (déplacées à la main), clé « blockchain:adresse ». */
  positions: z.record(z.string(), z.object({ x: z.number(), y: z.number() })).default({}),
  seen: z.array(seenTransferSchema).max(200000).default([]),
});
export type Project = z.infer<typeof projectSchema>;

export const EXPORT_FORMAT = "traceur-dossier";

export const exportFileSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  notice: z.string(),
  project: projectSchema,
  /** Réponses brutes des sources, indexées par leur empreinte SHA-256. */
  raw: z.record(z.string().regex(/^[0-9a-f]{64}$/), z.string()),
});
export type ExportFile = z.infer<typeof exportFileSchema>;

export const NOTICE =
  "Document d'aide à l'analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être confirmées par réquisition.";

export function signedShas(p: Project): string[] {
  const s = new Set<string>();
  for (const e of p.journal)
    if (e.type === "signed" && e.record.action === "consultation" && e.record.sha256) s.add(e.record.sha256);
  return [...s];
}

export function exportFileName(p: Project, at: Date, ext: "json" | "csv" | "pdf" = "json"): string {
  const base = (p.kind === "libre" ? "consultation-libre" : `${p.procedureNumber}-${p.title}`)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return `kryptoflux_${base || "dossier"}_${at.toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`;
}
