import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { z } from "zod";
import { CHAINS } from "@/lib/chains/types";

/**
 * Enregistrement d'audit signé par le serveur (HMAC-SHA256).
 * Il est conservé dans le dossier local de l'enquêteur ; toute modification
 * ultérieure d'un champ invalide la signature (contrôle « Vérifier l'intégrité »).
 */
export const auditRecordSchema = z.object({
  v: z.literal(1),
  id: z.string().uuid(),
  action: z.enum(["consultation", "export"]),
  at: z.string().datetime(),
  chain: z.enum(CHAINS).nullable(),
  address: z.string().max(120).nullable(),
  source: z.string().max(200),
  requestUrl: z.string().max(2000).nullable(),
  httpStatus: z.number().int().nullable(),
  /** Empreinte de la réponse de la source (consultation) ou du fichier exporté (export). */
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .nullable(),
  /** Pour une réponse servie par le cache du serveur : date de la récupération d'origine. */
  fetchedAt: z.string().datetime().nullable(),
  fromCache: z.boolean(),
  sig: z.string().regex(/^[0-9a-f]{64}$/),
});

export type AuditRecord = z.infer<typeof auditRecordSchema>;
export type UnsignedRecord = Omit<AuditRecord, "sig">;

const FIELDS = [
  "v",
  "id",
  "action",
  "at",
  "chain",
  "address",
  "source",
  "requestUrl",
  "httpStatus",
  "sha256",
  "fetchedAt",
  "fromCache",
] as const;

/** Forme canonique : champs dans un ordre fixe, sérialisés en JSON. */
export function canonical(r: UnsignedRecord): string {
  return JSON.stringify(FIELDS.map((k) => r[k] ?? null));
}

function mac(secret: string, r: UnsignedRecord): string {
  return bytesToHex(hmac(sha256, utf8ToBytes(`audit:${secret}`), utf8ToBytes(canonical(r))));
}

export function signRecord(secret: string, r: UnsignedRecord): AuditRecord {
  return { ...r, sig: mac(secret, r) };
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function verifyRecord(secret: string, r: AuditRecord): boolean {
  const { sig, ...rest } = r;
  return constantTimeEqual(sig, mac(secret, rest));
}
