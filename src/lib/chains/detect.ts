import { base58, bech32, bech32m, createBase58check } from "@scure/base";
import { sha256 } from "@noble/hashes/sha2.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import {
  bchFromLegacy,
  detectBitcoinCash,
  detectDogecoin,
  detectShielded,
  detectTon,
  detectXrp,
  detectZcashTransparent,
  SHIELDED_LABELS,
} from "./formats";
import { detectMonero } from "./monero";
import { type AddressKind, type Chain, CHAIN_LABELS, CHAINS, isEvm } from "./types";

const base58check = createBase58check(sha256);

export type DetectResult =
  { ok: true; chain: Chain; address: string; kind: AddressKind } | { ok: false; error: string };

const ERR_UNKNOWN =
  "Format d'adresse non reconnu. Formats acceptés : Bitcoin (1…, 3…, bc1…), Litecoin (L…, M…, ltc1…), Dogecoin (D…), Bitcoin Cash (bitcoincash:q…), Zcash (t1…, t3…), Ethereum et réseaux compatibles (0x suivi de 40 caractères hexadécimaux), Tron (T…, 34 caractères), Solana (32 à 44 caractères), XRP (r…), TON (EQ…, UQ…), Monero (4…, 8…).";

function decodeBase58check(input: string): Uint8Array | null {
  try {
    return base58check.decode(input);
  } catch {
    return null;
  }
}

/** Adresse au format EIP-55 (casse de contrôle). `hex40` : 40 caractères hexadécimaux en minuscules. */
export function toEip55(hex40: string): string {
  const lower = hex40.toLowerCase();
  const hash = bytesToHex(keccak_256(utf8ToBytes(lower)));
  let out = "0x";
  for (let i = 0; i < 40; i++) {
    out += parseInt(hash[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  }
  return out;
}

function detectEvm(input: string): DetectResult | null {
  if (!/^0x/i.test(input)) return null;
  const body = input.slice(2);
  if (!/^[0-9a-fA-F]{40}$/.test(body)) {
    return {
      ok: false,
      error: "Adresse 0x invalide : elle doit contenir exactement 40 caractères hexadécimaux après « 0x ».",
    };
  }
  const checksummed = toEip55(body);
  const isMixed = body !== body.toLowerCase() && body !== body.toUpperCase();
  if (isMixed && checksummed !== `0x${body}`) {
    return {
      ok: false,
      error:
        "Adresse 0x invalide : la somme de contrôle (majuscules/minuscules, EIP-55) ne correspond pas. Vérifiez une faute de frappe.",
    };
  }
  return { ok: true, chain: "ethereum", address: checksummed, kind: "evm" };
}

function detectTron(input: string): DetectResult | null {
  if (!input.startsWith("T")) return null;
  const payload = decodeBase58check(input);
  if (payload && payload.length === 21 && payload[0] === 0x41) {
    return { ok: true, chain: "tron", address: input, kind: "tron" };
  }
  return {
    ok: false,
    error:
      "Adresse Tron invalide : format ou somme de contrôle incorrect (une adresse Tron fait 34 caractères et commence par T).",
  };
}

function detectBitcoinBase58(input: string): DetectResult | null {
  if (!/^[13]/.test(input)) return null;
  const payload = decodeBase58check(input);
  if (payload && payload.length === 21) {
    if (payload[0] === 0x00) return { ok: true, chain: "bitcoin", address: input, kind: "btc-p2pkh" };
    if (payload[0] === 0x05) return { ok: true, chain: "bitcoin", address: input, kind: "btc-p2sh" };
  }
  return {
    ok: false,
    error: "Adresse Bitcoin invalide : format ou somme de contrôle incorrect. Vérifiez une faute de frappe.",
  };
}

function detectBitcoinBech32(input: string): DetectResult | null {
  const lower = input.toLowerCase();
  if (lower.startsWith("tb1") || lower.startsWith("bcrt1")) {
    return { ok: false, error: "Adresse de réseau de test Bitcoin : non prise en charge." };
  }
  if (!lower.startsWith("bc1")) return null;
  if (input !== lower && input !== input.toUpperCase()) {
    return { ok: false, error: "Adresse bech32 invalide : mélange de majuscules et de minuscules." };
  }
  const invalid: DetectResult = {
    ok: false,
    error: "Adresse Bitcoin bech32 invalide : somme de contrôle incorrecte. Vérifiez une faute de frappe.",
  };
  // Version 0 : bech32 ; versions 1 à 16 : bech32m (BIP-350).
  let decoded: { prefix: string; words: number[] } | null = null;
  let variant: "bech32" | "bech32m" | null = null;
  try {
    decoded = bech32.decode(lower as `${string}1${string}`, 90);
    variant = "bech32";
  } catch {
    try {
      decoded = bech32m.decode(lower as `${string}1${string}`, 90);
      variant = "bech32m";
    } catch {
      return invalid;
    }
  }
  if (!decoded || decoded.prefix !== "bc" || decoded.words.length < 1) return invalid;
  const version = decoded.words[0];
  let program: Uint8Array;
  try {
    program = bech32.fromWords(decoded.words.slice(1));
  } catch {
    return invalid;
  }
  if (version > 16 || program.length < 2 || program.length > 40) return invalid;
  if (version === 0) {
    if (variant !== "bech32" || (program.length !== 20 && program.length !== 32)) return invalid;
    return { ok: true, chain: "bitcoin", address: lower, kind: "btc-segwit-v0" };
  }
  if (variant !== "bech32m") return invalid;
  if (version === 1 && program.length === 32) {
    return { ok: true, chain: "bitcoin", address: lower, kind: "btc-taproot" };
  }
  return { ok: true, chain: "bitcoin", address: lower, kind: "btc-segwit" };
}

function detectLitecoin(input: string): DetectResult | null {
  const lower = input.toLowerCase();
  if (lower.startsWith("ltc1")) {
    const invalid: DetectResult = {
      ok: false,
      error: "Adresse Litecoin ltc1 invalide : somme de contrôle incorrecte. Vérifiez une faute de frappe.",
    };
    if (input !== lower && input !== input.toUpperCase()) return invalid;
    for (const codec of [bech32, bech32m]) {
      try {
        const d = codec.decode(lower as `${string}1${string}`, 90);
        if (d.prefix !== "ltc" || d.words.length < 1) return invalid;
        const v = d.words[0];
        if ((v === 0) !== (codec === bech32)) return invalid;
        const prog = bech32.fromWords(d.words.slice(1));
        if (prog.length < 2 || prog.length > 40 || (v === 0 && prog.length !== 20 && prog.length !== 32))
          return invalid;
        return { ok: true, chain: "litecoin", address: lower, kind: "ltc-segwit" };
      } catch {
        /* essai suivant */
      }
    }
    return invalid;
  }
  if (!/^[LM]/.test(input)) return null;
  const payload = decodeBase58check(input);
  if (payload && payload.length === 21) {
    if (payload[0] === 0x30) return { ok: true, chain: "litecoin", address: input, kind: "ltc-p2pkh" };
    if (payload[0] === 0x32) return { ok: true, chain: "litecoin", address: input, kind: "ltc-p2sh" };
  }
  return {
    ok: false,
    error: "Adresse Litecoin invalide : format ou somme de contrôle incorrect. Vérifiez une faute de frappe.",
  };
}

const PREFIX = new RegExp(`^(${CHAINS.join("|")}):(.+)$`, "i");

/**
 * Détecte automatiquement la blockchain d'une adresse saisie et la normalise.
 * Un préfixe « réseau: » (ex. « base:0x… », « litecoin:3… ») précise le réseau quand l'adresse seule
 * ne suffit pas : une adresse 0x existe sur tous les réseaux compatibles Ethereum.
 */
export function detectAddress(raw: string): DetectResult {
  const trimmed = raw.trim().replace(/\s+/g, "");
  const m = PREFIX.exec(trimmed);
  if (m) {
    const chain = m[1].toLowerCase() as Chain;
    const d = detectPlain(m[2]);
    if (!d.ok) return d;
    if (d.chain === chain) return d;
    if (isEvm(chain) && d.kind === "evm") return { ...d, chain };
    if (chain === "litecoin" && d.kind === "btc-p2sh") return { ok: true, chain, address: d.address, kind: "ltc-p2sh" };
    // Bitcoin Cash garde l'ancien format de Bitcoin (1…, 3…) : « bitcoincash:1… » est converti en CashAddr.
    if (chain === "bitcoincash" && (d.kind === "btc-p2pkh" || d.kind === "btc-p2sh")) {
      const payload = decodeBase58check(d.address);
      if (payload) {
        const address = bchFromLegacy(payload.slice(1), d.kind === "btc-p2sh");
        return { ok: true, chain, address, kind: d.kind === "btc-p2sh" ? "bch-p2sh" : "bch-p2pkh" };
      }
    }
    return { ok: false, error: `Cette adresse n'est pas une adresse ${CHAIN_LABELS[chain]}.` };
  }
  return detectPlain(trimmed);
}

/** Référence d'adresse pour l'URL et la saisie : préfixe « réseau: » seulement s'il est nécessaire. */
export function addressRef(chain: Chain, address: string): string {
  const d = detectPlain(address);
  return d.ok && d.chain === chain ? address : `${chain}:${address}`;
}

/** Adresse Monero reconnue : pas de fiche d'adresse classique (rien de public à lire), mais une fiche explicative. */
export const MONERO_MESSAGE =
  "Adresse Monero reconnue. Monero masque l'expéditeur, le destinataire et le montant : aucun explorateur public ne permet de suivre ces fonds. Ouvrez la fiche Monero pour les pistes qui restent.";

function detectPlain(input: string): DetectResult {
  const xmr = detectMonero(input);
  if (xmr) return { ok: false, error: xmr.ok ? MONERO_MESSAGE : xmr.error };
  const shielded = detectShielded(input);
  if (shielded)
    return {
      ok: false,
      error: shielded.ok
        ? `${SHIELDED_LABELS[shielded.kind]} : montants et adresses masqués, pas de suivi possible.`
        : shielded.error,
    };
  if (!input) return { ok: false, error: "Saisissez une adresse." };
  if (input.length > 110) return { ok: false, error: ERR_UNKNOWN };
  if (/^[mn2]/.test(input) && decodeBase58check(input)) {
    return { ok: false, error: "Adresse de réseau de test Bitcoin : non prise en charge." };
  }
  // Une adresse Tron valide peut commencer par « TB1 » : elle passe avant le test « réseau de test Bitcoin (tb1…) ».
  const tron = detectTron(input);
  if (tron?.ok) return tron;
  const r =
    detectEvm(input) ?? detectBitcoinBech32(input) ?? detectLitecoin(input) ?? tron ?? detectBitcoinBase58(input);
  if (r?.ok) return r;
  const more = detectMore(input);
  if (more?.ok) return more;
  // Une adresse Solana peut commencer par 1, 3, L, M ou T : elle n'est retenue qu'après échec des autres formats.
  return detectSolana(input) ?? r ?? more ?? { ok: false, error: ERR_UNKNOWN };
}

/** XRP, TON, Dogecoin, Zcash transparent, Bitcoin Cash (CashAddr). */
function detectMore(input: string): DetectResult | null {
  const xrp = detectXrp(input);
  if (xrp) return xrp.ok ? { ok: true, chain: "xrp", address: xrp.address, kind: "xrp" } : xrp;
  const ton = detectTon(input);
  if (ton) return ton.ok ? { ok: true, chain: "ton", address: ton.address, kind: "ton" } : ton;
  const doge = detectDogecoin(input);
  if (doge) return doge.ok ? { ok: true, chain: "dogecoin", address: doge.address, kind: doge.kind } : doge;
  const zec = detectZcashTransparent(input);
  if (zec) return zec.ok ? { ok: true, chain: "zcash", address: zec.address, kind: zec.kind } : zec;
  const bch = detectBitcoinCash(input);
  if (bch) return bch.ok ? { ok: true, chain: "bitcoincash", address: bch.address, kind: bch.kind } : bch;
  return null;
}

/** Décode du base58 simple (sans somme de contrôle) ; null si invalide. */
function decodeBase58(input: string): Uint8Array | null {
  try {
    return base58.decode(input);
  } catch {
    return null;
  }
}

/**
 * Solana : clé publique de 32 octets en base58 (32 à 44 caractères), sans somme de contrôle.
 * Une faute de frappe peut donc donner une autre adresse valide : la vérification se fait sur l'historique.
 */
function detectSolana(input: string): DetectResult | null {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input)) return null;
  const bytes = decodeBase58(input);
  return bytes && bytes.length === 32 ? { ok: true, chain: "solana", address: input, kind: "solana" } : null;
}

/** Signature de transaction Solana : 64 octets en base58 (86 à 88 caractères). */
export function isSolanaSignature(input: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(input)) return false;
  return decodeBase58(input)?.length === 64;
}

/** `monero` : l'identifiant est aussi cherché sur Monero si aucun réseau candidat ne le connaît. */
export type TxidDetect =
  { ok: true; txid: string; candidates: Chain[]; monero: boolean } | { ok: false; error: string };

/**
 * Reconnaît un identifiant de transaction (txid). « 0x » + 64 caractères : réseaux compatibles Ethereum ;
 * 64 caractères hexadécimaux : Bitcoin, Tron, Litecoin, XRP, TON, Dogecoin, Bitcoin Cash, Zcash puis Monero
 * (essayés dans cet ordre) ; base64 de 44 caractères : TON. Préfixe « réseau: » accepté,
 * y compris « monero: ».
 */
export function detectTxid(raw: string): TxidDetect | null {
  let input = raw.trim().replace(/\s+/g, "");
  const xmr = /^monero:([0-9a-fA-F]{64})$/i.exec(input);
  if (xmr) return { ok: true, txid: xmr[1].toLowerCase(), candidates: [], monero: true };
  let forced: Chain | null = null;
  const m = PREFIX.exec(input);
  if (m) {
    forced = m[1].toLowerCase() as Chain;
    input = m[2];
  }
  if (isSolanaSignature(input)) {
    if (forced && forced !== "solana")
      return { ok: false, error: `Cet identifiant n'a pas le format d'une transaction ${CHAIN_LABELS[forced]}.` };
    return { ok: true, txid: input, candidates: ["solana"], monero: false };
  }
  // Identifiant TON en base64 (44 caractères), tel que l'affichent certains explorateurs.
  if (/^[A-Za-z0-9+/_-]{43}=$/.test(input) && /[+/_=-]/.test(input)) {
    if (forced && forced !== "ton")
      return { ok: false, error: `Cet identifiant n'a pas le format d'une transaction ${CHAIN_LABELS[forced]}.` };
    return { ok: true, txid: input, candidates: ["ton"], monero: false };
  }
  const evm = /^0x[0-9a-fA-F]{64}$/.test(input);
  const bare = /^[0-9a-fA-F]{64}$/.test(input);
  if (!evm && !bare) return null;
  if (forced === "solana")
    return { ok: false, error: "Cet identifiant n'a pas le format d'une signature de transaction Solana." };
  // Ordre d'essai : réseaux les plus fréquents d'abord ; un identifiant tout en MAJUSCULES vient en général du XRP Ledger.
  const upper = !evm && input === input.toUpperCase() && /[A-F]/.test(input);
  const candidates: Chain[] = evm
    ? ["ethereum"]
    : upper
      ? ["xrp", "bitcoin", "tron", "litecoin", "ton", "dogecoin", "bitcoincash", "zcash"]
      : ["bitcoin", "tron", "litecoin", "xrp", "ton", "dogecoin", "bitcoincash", "zcash"];
  if (forced) {
    if (evm !== isEvm(forced))
      return { ok: false, error: `Cet identifiant n'a pas le format d'une transaction ${CHAIN_LABELS[forced]}.` };
    return { ok: true, txid: input.toLowerCase(), candidates: [forced], monero: false };
  }
  return { ok: true, txid: input.toLowerCase(), candidates, monero: !evm };
}
