import { z } from "zod";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), "Date invalide");

export const addressInput = z.object({
  address: z.string().trim().min(1, "Adresse manquante").max(120),
  /** Renvoyer aussi les réponses brutes des sources, pour archivage dans le dossier local. */
  archiveRaw: z.boolean().default(true),
});

export const transfersInput = addressInput.extend({
  asset: z
    .string()
    .regex(/^[A-Za-z0-9]{1,12}$/)
    .default("native"),
  cursor: z.string().max(2000).nullable().default(null),
  from: date.nullable().default(null),
  to: date.nullable().default(null),
  minAmount: z
    .string()
    .trim()
    .regex(/^\d*(?:[.,]\d*)?$/, "Montant minimal invalide (chiffres, virgule ou point)")
    .max(40)
    .nullable()
    .default(null)
    .transform((s) => (s && /\d/.test(s) ? s : null)),
});

export type TransfersInput = z.infer<typeof transfersInput>;

/** Variante « en flux » : la réponse arrive ligne par ligne (progression, puis résultat). */
export const transfersStreamInput = transfersInput.extend({ stream: z.boolean().default(false) });

export const verifyInput = z.object({
  records: z.array(z.unknown()).max(20000),
});

export const signExportInput = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  label: z.string().trim().min(1).max(200),
});
