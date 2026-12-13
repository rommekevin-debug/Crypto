import { keccak_256 } from "@noble/hashes/sha3.js";

/*
 * Monero (XMR) : reconnu, non traçable. Une adresse Monero publique ne révèle ni solde ni historique,
 * et une transaction ne montre ni l'expéditeur, ni le destinataire, ni le montant.
 * On vérifie quand même la somme de contrôle (Keccak-256) pour ne jamais présenter comme « adresse Monero »
 * une suite de caractères mal recopiée.
 *
 * Format : base58 propre à Monero (blocs de 8 octets codés sur 11 caractères), puis
 * préfixe réseau (1 octet ici) + clé publique de dépense (32) + clé publique de visualisation (32)
 * [+ identifiant de paiement (8) pour une adresse intégrée] + somme de contrôle (4).
 */

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const FULL_BLOCK = 8;
const FULL_ENCODED = 11;
/** Nombre de caractères codant un bloc de n octets (n = 0 à 8). */
const ENCODED_SIZES = [0, 2, 3, 5, 6, 7, 9, 10, 11];

export type MoneroKind = "standard" | "subaddress" | "integrated";

export const MONERO_KIND_LABELS: Record<MoneroKind, string> = {
  standard: "Adresse Monero principale (commence par 4)",
  subaddress: "Sous-adresse Monero (commence par 8)",
  integrated: "Adresse Monero intégrée (commence par 4, avec identifiant de paiement)",
};

const MAINNET: Record<number, { kind: MoneroKind; bytes: number }> = {
  18: { kind: "standard", bytes: 69 },
  42: { kind: "subaddress", bytes: 69 },
  19: { kind: "integrated", bytes: 77 },
};
/** Préfixes des réseaux de test (testnet, stagenet). */
const TEST_PREFIXES = new Set([53, 54, 63, 24, 25, 36]);

function decodeBlock(block: string, size: number): Uint8Array | null {
  let n = BigInt(0);
  for (const ch of block) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return null;
    n = n * BigInt(58) + BigInt(v);
  }
  if (n >> BigInt(8 * size) !== BigInt(0)) return null;
  const out = new Uint8Array(size);
  for (let i = size - 1; i >= 0; i--) {
    out[i] = Number(n & BigInt(0xff));
    n >>= BigInt(8);
  }
  return out;
}

/** Décodage base58 Monero ; null si le texte n'en est pas. */
export function decodeMoneroBase58(input: string): Uint8Array | null {
  const full = Math.floor(input.length / FULL_ENCODED);
  const rest = input.length % FULL_ENCODED;
  const lastSize = ENCODED_SIZES.indexOf(rest);
  if (lastSize < 0) return null;
  const out = new Uint8Array(full * FULL_BLOCK + lastSize);
  for (let i = 0; i <= full; i++) {
    const size = i < full ? FULL_BLOCK : lastSize;
    if (size === 0) break;
    const b = decodeBlock(input.slice(i * FULL_ENCODED, i * FULL_ENCODED + ENCODED_SIZES[size]), size);
    if (!b) return null;
    out.set(b, i * FULL_BLOCK);
  }
  return out;
}

/** Encodage base58 Monero (sert aux tests et à la vérification). */
export function encodeMoneroBase58(data: Uint8Array): string {
  let s = "";
  for (let i = 0; i < data.length; i += FULL_BLOCK) {
    const block = data.slice(i, i + FULL_BLOCK);
    let n = BigInt(0);
    for (const b of block) n = (n << BigInt(8)) + BigInt(b);
    let chunk = "";
    for (let k = 0; k < ENCODED_SIZES[block.length]; k++) {
      chunk = ALPHABET[Number(n % BigInt(58))] + chunk;
      n /= BigInt(58);
    }
    s += chunk;
  }
  return s;
}

export type MoneroDetect = { ok: true; address: string; kind: MoneroKind } | { ok: false; error: string };

const LOOKS_LIKE = /^[1-9A-HJ-NP-Za-km-z]{95}$|^[1-9A-HJ-NP-Za-km-z]{106}$/;

/**
 * Reconnaît une adresse Monero (réseau principal), somme de contrôle comprise.
 * null : ce n'est pas une adresse Monero (ni même son allure) ; { ok: false } : allure Monero mais invalide.
 */
export function detectMonero(raw: string): MoneroDetect | null {
  let input = raw.trim().replace(/\s+/g, "");
  // URI de paiement « monero:ADRESSE?tx_amount=… »
  const uri = /^monero:(?:\/\/)?([^?#]*)/i.exec(input);
  if (uri) input = uri[1];
  if (!LOOKS_LIKE.test(input)) return null;
  const bytes = decodeMoneroBase58(input);
  if (!bytes) return /^[48]/.test(input) ? { ok: false, error: ERR_CHECKSUM } : null;
  const prefix = bytes[0];
  if (TEST_PREFIXES.has(prefix))
    return { ok: false, error: "Adresse d'un réseau de test Monero : sans valeur réelle, non prise en charge." };
  const net = MAINNET[prefix];
  if (!net || net.bytes !== bytes.length) return /^[48]/.test(input) ? { ok: false, error: ERR_CHECKSUM } : null;
  const body = bytes.slice(0, -4);
  const sum = keccak_256(body).slice(0, 4);
  if (!sum.every((b, i) => b === bytes[bytes.length - 4 + i])) return { ok: false, error: ERR_CHECKSUM };
  return { ok: true, address: input, kind: net.kind };
}

const ERR_CHECKSUM =
  "Adresse Monero invalide : la somme de contrôle ne correspond pas. Vérifiez une faute de frappe (copiez-collez l'adresse en entier).";

/** Lien vers l'explorateur public, ouvert par l'enquêteur lui-même (jamais appelé par le navigateur en arrière-plan). */
export const moneroExplorerTx = (txid: string) => `https://xmrchain.net/tx/${txid}`;
