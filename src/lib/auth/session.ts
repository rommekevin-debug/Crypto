import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { constantTimeEqual } from "@/lib/audit/record";

/** Session sans base de données : jeton « v1.<expiration>.<HMAC> » dans un cookie httpOnly. */
export const SESSION_COOKIE = "traceur_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 3600;

const mac = (secret: string, payload: string) =>
  bytesToHex(hmac(sha256, utf8ToBytes(`session:${secret}`), utf8ToBytes(payload)));

export function createSessionToken(secret: string, nowMs = Date.now(), ttlSeconds = SESSION_TTL_SECONDS): string {
  const exp = Math.floor(nowMs / 1000) + ttlSeconds;
  const payload = `v1.${exp}`;
  return `${payload}.${mac(secret, payload)}`;
}

export function verifySessionToken(secret: string | undefined, token: string | undefined, nowMs = Date.now()): boolean {
  if (!secret || !token) return false;
  const m = /^(v1\.(\d{1,12}))\.([0-9a-f]{64})$/.exec(token);
  if (!m) return false;
  if (Number(m[2]) * 1000 <= nowMs) return false;
  return constantTimeEqual(m[3], mac(secret, m[1]));
}

/** Comparaison du mot de passe en temps constant (on compare des empreintes de même longueur). */
export function passwordMatches(secret: string, expected: string, given: string): boolean {
  const h = (s: string) => bytesToHex(hmac(sha256, utf8ToBytes(`password:${secret}`), utf8ToBytes(s)));
  return constantTimeEqual(h(expected), h(given));
}

/** Limitation des tentatives de connexion (mémoire de l'instance serveur). */
const attempts = new Map<string, { count: number; resetAt: number }>();
export function tooManyAttempts(key: string, nowMs = Date.now(), max = 10, windowMs = 15 * 60_000): boolean {
  const a = attempts.get(key);
  if (!a || a.resetAt < nowMs) {
    attempts.set(key, { count: 1, resetAt: nowMs + windowMs });
    return false;
  }
  a.count++;
  return a.count > max;
}
