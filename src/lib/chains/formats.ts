import { base58xrp, base64, base64url, bech32, bech32m, createBase58check } from "@scure/base";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

/*
 * Formats d'adresse des réseaux ajoutés en décembre 2026 : Dogecoin, Bitcoin Cash, Zcash (transparent),
 * XRP et TON. Chaque fonction vérifie la somme de contrôle ; null = « ce n'est pas ce format ».
 * Résultat { ok: false } = format reconnu mais adresse invalide (faute de frappe probable).
 */

export type FormatResult<K extends string> = { ok: true; address: string; kind: K } | { ok: false; error: string };

const base58check = createBase58check(sha256);

function b58check(input: string): Uint8Array | null {
  try {
    return base58check.decode(input);
  } catch {
    return null;
  }
}

const typo = (name: string) =>
  `Adresse ${name} invalide : format ou somme de contrôle incorrect. Vérifiez une faute de frappe.`;

/* ---------- Dogecoin : D… (P2PKH, 0x1e), A… ou 9… (P2SH, 0x16) ---------- */

export function detectDogecoin(input: string): FormatResult<"doge-p2pkh" | "doge-p2sh"> | null {
  if (!/^[DA9][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(input)) return null;
  const p = b58check(input);
  if (p && p.length === 21) {
    if (p[0] === 0x1e) return { ok: true, address: input, kind: "doge-p2pkh" };
    if (p[0] === 0x16) return { ok: true, address: input, kind: "doge-p2sh" };
  }
  // « A… » et « 9… » sont aussi des débuts possibles d'autres formats : on ne signale une faute que pour « D… ».
  return input.startsWith("D") && input.length === 34 ? { ok: false, error: typo("Dogecoin") } : null;
}

/* ---------- Zcash transparent : t1… (P2PKH) et t3… (P2SH), 35 caractères ---------- */

export function detectZcashTransparent(input: string): FormatResult<"zec-t1" | "zec-t3"> | null {
  if (!/^t[13][1-9A-HJ-NP-Za-km-z]{33}$/.test(input)) return null;
  const p = b58check(input);
  if (p && p.length === 22 && p[0] === 0x1c) {
    if (p[1] === 0xb8) return { ok: true, address: input, kind: "zec-t1" };
    if (p[1] === 0xbd) return { ok: true, address: input, kind: "zec-t3" };
  }
  return { ok: false, error: typo("Zcash") };
}

/**
 * Zcash « blindé » : les montants et les adresses sont masqués, comme sur Monero.
 * zs1… (Sapling) est aussi le format des adresses Pirate Chain (ARRR) : on ne peut pas les distinguer.
 * u1… : adresse « unifiée », qui peut regrouper une partie blindée et une partie transparente.
 */
export type ShieldedKind = "zec-sapling" | "zec-unified" | "zec-sprout";

export const SHIELDED_LABELS: Record<ShieldedKind, string> = {
  "zec-sapling": "Adresse blindée zs1… (Zcash, ou Pirate Chain qui utilise le même format)",
  "zec-unified": "Adresse unifiée Zcash u1… (partie blindée, parfois aussi une partie transparente)",
  "zec-sprout": "Ancienne adresse blindée Zcash zc… (format « Sprout », abandonné)",
};

export function detectShielded(input: string): FormatResult<ShieldedKind> | null {
  const lower = input.toLowerCase();
  if (lower.startsWith("zs1") && input.length >= 70 && input.length <= 90) {
    try {
      const d = bech32.decode(lower as `${string}1${string}`, 120);
      if (d.prefix === "zs" && bech32.fromWords(d.words).length === 43)
        return { ok: true, address: lower, kind: "zec-sapling" };
    } catch {
      /* somme de contrôle fausse */
    }
    return { ok: false, error: typo("blindée zs1…") };
  }
  if (lower.startsWith("u1") && input.length >= 100) {
    try {
      const d = bech32m.decode(lower as `${string}1${string}`, 2000);
      if (d.prefix === "u") return { ok: true, address: lower, kind: "zec-unified" };
    } catch {
      /* somme de contrôle fausse */
    }
    return { ok: false, error: typo("unifiée Zcash") };
  }
  if (/^zc[1-9A-HJ-NP-Za-km-z]{93}$/.test(input)) {
    const p = b58check(input);
    if (p && p.length === 70 && p[0] === 0x16 && p[1] === 0x9a) return { ok: true, address: input, kind: "zec-sprout" };
    return { ok: false, error: typo("blindée Zcash") };
  }
  return null;
}

/* ---------- Bitcoin Cash : CashAddr (bitcoincash:q… / p…), forme gardée sans préfixe ---------- */

const CASH_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

function cashPolymod(values: number[]): bigint {
  const GEN = [
    BigInt("0x98f2bc8e61"),
    BigInt("0x79b76d99e2"),
    BigInt("0xf33e5fb3c4"),
    BigInt("0xae2eabe2a8"),
    BigInt("0x1e4f43e470"),
  ];
  let c = BigInt(1);
  for (const d of values) {
    const c0 = c >> BigInt(35);
    c = ((c & BigInt("0x07ffffffff")) << BigInt(5)) ^ BigInt(d);
    for (let i = 0; i < 5; i++) if ((c0 >> BigInt(i)) & BigInt(1)) c ^= GEN[i];
  }
  return c ^ BigInt(1);
}

export function detectBitcoinCash(raw: string): FormatResult<"bch-p2pkh" | "bch-p2sh"> | null {
  const lower = raw.toLowerCase();
  const body = lower.startsWith("bitcoincash:") ? lower.slice(12) : lower;
  if (!/^[qp][qpzry9x8gf2tvdw0s3jn54khce6mua7l]{41}$/.test(body)) return null;
  if (raw !== lower && raw !== raw.toUpperCase())
    return { ok: false, error: "Adresse Bitcoin Cash invalide : mélange de majuscules et de minuscules." };
  const prefix = [..."bitcoincash"].map((c) => c.charCodeAt(0) & 31);
  const data = [...body].map((c) => CASH_CHARSET.indexOf(c));
  if (cashPolymod([...prefix, 0, ...data]) !== BigInt(0)) return { ok: false, error: typo("Bitcoin Cash") };
  return { ok: true, address: body, kind: body.startsWith("q") ? "bch-p2pkh" : "bch-p2sh" };
}

/** Ancienne forme d'une adresse Bitcoin Cash (1…, 3…, identique à Bitcoin) → CashAddr sans préfixe. */
export function bchFromLegacy(hash160: Uint8Array, p2sh: boolean): string {
  const payload = [p2sh ? 8 : 0, ...hash160];
  // Conversion 8 bits → 5 bits.
  const words: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const v of payload) {
    acc = (acc << 8) | v;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      words.push((acc >> bits) & 31);
    }
  }
  if (bits > 0) words.push((acc << (5 - bits)) & 31);
  const prefix = [..."bitcoincash"].map((c) => c.charCodeAt(0) & 31);
  const mod = cashPolymod([...prefix, 0, ...words, 0, 0, 0, 0, 0, 0, 0, 0]);
  const check: number[] = [];
  for (let i = 0; i < 8; i++) check.push(Number((mod >> BigInt(5 * (7 - i))) & BigInt(31)));
  return [...words, ...check].map((w) => CASH_CHARSET[w]).join("");
}

/* ---------- XRP : r… (base58 avec l'alphabet propre à XRP, double SHA-256) ---------- */

function xrpDecode(input: string): Uint8Array | null {
  try {
    const bytes = base58xrp.decode(input);
    if (bytes.length < 5) return null;
    const body = bytes.slice(0, -4);
    const sum = sha256(sha256(body)).slice(0, 4);
    return sum.every((b, i) => b === bytes[bytes.length - 4 + i]) ? body : null;
  } catch {
    return null;
  }
}

function xrpEncode(body: Uint8Array): string {
  const sum = sha256(sha256(body)).slice(0, 4);
  const full = new Uint8Array(body.length + 4);
  full.set(body);
  full.set(sum, body.length);
  return base58xrp.encode(full);
}

/** Adresse XRP classique (r…) ; une « X-adresse » (X…, qui inclut le tag de destination) est convertie en r…. */
export function detectXrp(input: string): (FormatResult<"xrp"> & { tag?: number }) | null {
  if (/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(input)) {
    const body = xrpDecode(input);
    if (body && body.length === 21 && body[0] === 0) return { ok: true, address: input, kind: "xrp" };
    return { ok: false, error: typo("XRP") };
  }
  if (/^X[1-9A-HJ-NP-Za-km-z]{46}$/.test(input)) {
    const body = xrpDecode(input);
    // X-adresse : 0x05 0x44 (réseau principal) + compte (20 octets) + drapeau + tag (8 octets).
    if (!body || body.length !== 31 || body[0] !== 0x05 || body[1] !== 0x44)
      return { ok: false, error: typo("XRP (X…)") };
    const account = new Uint8Array(21);
    account.set(body.slice(2, 22), 1);
    const flag = body[22];
    let tag: number | undefined;
    if (flag === 1) tag = body[23] | (body[24] << 8) | (body[25] << 16) | (body[26] * 2 ** 24);
    return { ok: true, address: xrpEncode(account), kind: "xrp", ...(tag !== undefined ? { tag } : {}) };
  }
  return null;
}

/* ---------- TON : forme « lisible » (EQ…, UQ…, 48 caractères) ou brute (0:…) ---------- */

function crc16(data: Uint8Array): number {
  let crc = 0;
  for (const b of data) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}

/** Forme lisible « rebondissante » (EQ…, base64url) d'un compte TON : forme unique gardée par l'outil. */
export function tonFriendly(workchain: number, hash: Uint8Array): string {
  const b = new Uint8Array(36);
  b[0] = 0x11;
  b[1] = workchain & 0xff;
  b.set(hash, 2);
  const c = crc16(b.slice(0, 34));
  b[34] = c >> 8;
  b[35] = c & 0xff;
  return base64url.encode(b);
}

/** Forme brute « 0:HEX » → forme lisible EQ… ; null si invalide. */
export function tonFromRaw(raw: string): string | null {
  const m = /^(-1|0):([0-9a-fA-F]{64})$/.exec(raw);
  if (!m) return null;
  const hash = new Uint8Array(32);
  for (let i = 0; i < 32; i++) hash[i] = parseInt(m[2].slice(i * 2, i * 2 + 2), 16);
  return tonFriendly(Number(m[1]), hash);
}

/** Forme brute « 0:hex » (minuscules) d'une adresse lisible. */
export function tonToRaw(friendly: string): string | null {
  const d = decodeTonFriendly(friendly);
  return d ? `${d.workchain}:${bytesToHex(d.hash)}` : null;
}

function decodeTonFriendly(input: string): { workchain: number; hash: Uint8Array; testnet: boolean } | null {
  let b: Uint8Array;
  try {
    b = /[-_]/.test(input) ? base64url.decode(input) : base64.decode(input);
  } catch {
    return null;
  }
  if (b.length !== 36) return null;
  const c = crc16(b.slice(0, 34));
  if (b[34] !== c >> 8 || b[35] !== (c & 0xff)) return null;
  const tag = b[0] & 0x7f;
  if (tag !== 0x11 && tag !== 0x51) return null;
  const workchain = b[1] === 0xff ? -1 : b[1];
  if (workchain !== 0 && workchain !== -1) return null;
  return { workchain, hash: b.slice(2, 34), testnet: (b[0] & 0x80) !== 0 };
}

export function detectTon(input: string): FormatResult<"ton"> | null {
  const raw = tonFromRaw(input);
  if (raw) return { ok: true, address: raw, kind: "ton" };
  if (!/^[EUk0][Qf][A-Za-z0-9_\-+/]{46}$/.test(input)) return null;
  const d = decodeTonFriendly(input);
  if (!d) return { ok: false, error: typo("TON") };
  if (d.testnet)
    return { ok: false, error: "Adresse d'un réseau de test TON : sans valeur réelle, non prise en charge." };
  return { ok: true, address: tonFriendly(d.workchain, d.hash), kind: "ton" };
}
