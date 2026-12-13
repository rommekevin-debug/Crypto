import type { Chain } from "./types";
import { detectAddress } from "./detect";

/**
 * Retrouve les adresses dans un texte lu sur une image (reconnaissance de caractères).
 * La lecture confond parfois des caractères voisins (0/O/o, 1/l/I, 5/S, 8/B…) et coupe les
 * adresses longues en fin de ligne. On essaie donc des variantes et des recollages, mais on ne
 * retient QUE des adresses dont la somme de contrôle est juste : jamais une adresse « devinée ».
 * Exception signalée : une adresse 0x écrite tout en minuscules n'a pas de somme de contrôle.
 */

export interface FoundAddress {
  chain: Chain;
  address: string;
  /** false : adresse 0x sans contrôle de casse (EIP-55) : à vérifier caractère par caractère. */
  verified: boolean;
  /** true : des caractères ont été corrigés pour obtenir une somme de contrôle juste. */
  corrected: boolean;
}

/** Confusions fréquentes de la reconnaissance de caractères (première alternative essayée). */
const ALT: Record<string, string[]> = {
  "0": ["o", "O"],
  O: ["o", "0", "D"],
  o: ["0", "O"],
  D: ["0", "O"],
  I: ["1", "l", "i", "f"],
  j: ["i"],
  J: ["I"],
  l: ["1", "I", "i", "f"],
  "1": ["l", "I", "f"],
  i: ["j", "l", "1"],
  f: ["t", "1", "l", "I"],
  t: ["f"],
  r: ["n"],
  n: ["r", "h"],
  "5": ["S", "s"],
  S: ["5", "s"],
  s: ["S", "5"],
  "8": ["B"],
  B: ["8"],
  "2": ["Z", "z"],
  Z: ["2", "z"],
  z: ["Z", "2"],
  "6": ["G", "b"],
  G: ["6"],
  b: ["6", "h"],
  "9": ["g", "q"],
  g: ["9", "q"],
  q: ["g", "9"],
  u: ["v"],
  v: ["u"],
  c: ["C"],
  C: ["c"],
  k: ["K"],
  K: ["k"],
  p: ["P"],
  P: ["p"],
  w: ["W"],
  W: ["w"],
  x: ["X"],
  X: ["x"],
};

const MAX_TRIES = 6000;
const BECH32 = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

function check(s: string): { chain: Chain; address: string; kind: string } | null {
  const d = detectAddress(s);
  return d.ok ? d : null;
}

/** Alternatives d'un caractère : confusions connues, puis l'autre casse. */
function alts(c: string): string[] {
  const flip = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
  return [...new Set([...(ALT[c] ?? []), ...(flip !== c ? [flip] : [])])];
}

/**
 * Essaie 1 puis 2 corrections de caractères (dans la limite d'un budget d'essais) :
 * n'aboutit que si la somme de contrôle de l'adresse obtenue est juste.
 */
function search(chars: string[], from: number, altOf: (c: string) => string[], budget: { n: number }): string | null {
  const positions = chars.map((c, i) => (i >= from && altOf(c).length ? i : -1)).filter((i) => i >= 0);
  const c = [...chars];
  const rec = (picked: number[], k: number): string | null => {
    if (budget.n <= 0) return null;
    if (k === picked.length) {
      budget.n--;
      return check(c.join("")) ? c.join("") : null;
    }
    const i = picked[k];
    for (const a of altOf(chars[i])) {
      c[i] = a;
      const r = rec(picked, k + 1);
      if (r) return r;
    }
    c[i] = chars[i];
    return null;
  };
  for (let n = 1; n <= 2; n++) {
    const combos = (start: number, picked: number[]): string | null => {
      if (picked.length === n) return rec(picked, 0);
      for (let p = start; p < positions.length && budget.n > 0; p++) {
        const r = combos(p + 1, [...picked, positions[p]]);
        if (r) return r;
      }
      return null;
    };
    const r = combos(0, []);
    if (r) return r;
  }
  return null;
}

/** Variantes sans caractère « doublé » (la lecture voit parfois « Xx » ou « lL » pour un seul caractère). */
function undouble(token: string, max: number): string[] {
  const same = (a: string, b: string) =>
    a.toLowerCase() === b.toLowerCase() || (/[1lI|i]/.test(a) && /[1lI|i]/.test(b)) || (ALT[a] ?? []).includes(b);
  // Chaque doublon : on retire l'un ou l'autre des deux caractères.
  const del: number[][] = [];
  for (let i = 1; i < token.length; i++) if (same(token[i - 1], token[i])) del.push([i - 1, i]);
  const cut = (t: string, drop: number[]) => [...t].filter((_, i) => !drop.includes(i)).join("");
  const out: string[] = [];
  for (const d of del) for (const i of d) out.push(cut(token, [i]));
  if (max >= 2)
    for (let a = 0; a < del.length; a++)
      for (let b = a + 1; b < del.length; b++)
        if (del[b][0] > del[a][1]) for (const i of del[a]) for (const j of del[b]) out.push(cut(token, [i, j]));
  return out.slice(0, 40);
}

/**
 * Variantes de longueur : « rn » lu « m » ou « n » (et l'inverse), lettre répétée lue une fois de moins
 * (« rrr » lu « rr » : la lecture fusionne parfois les lettres identiques voisines).
 */
function respell(token: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < token.length; i++) {
    if (token[i] === "m" || token[i] === "n") out.push(token.slice(0, i) + "rn" + token.slice(i + 1));
    if (token[i] === "r" && token[i + 1] === "n") out.push(token.slice(0, i) + "m" + token.slice(i + 2));
    if (i > 0 && token[i] === token[i - 1]) out.push(token.slice(0, i) + token[i] + token.slice(i));
  }
  return [...new Set(out)];
}

/** Confusions possibles entre caractères hexadécimaux (adresses 0x). */
const HEX_ALT: Record<string, string[]> = {
  "8": ["B"],
  B: ["8"],
  "0": ["D"],
  D: ["0"],
  "6": ["b"],
  b: ["6"],
  "1": ["f"],
  f: ["1"],
  c: ["C"],
  C: ["c"],
};

/**
 * Adresse 0x en casse mélangée dont la somme de contrôle (EIP-55) est fausse : essai de 1 ou 2 corrections.
 * Cette somme de contrôle ne repose que sur la casse des lettres : une adresse prise au hasard la satisfait
 * avec une probabilité de 1 sur 2^(nombre de lettres). Le nombre d'essais est donc limité pour que le risque
 * de proposer une adresse fausse reste inférieur à 1 sur 1 000.
 */
function fixEip55(body: string): string | null {
  const letters = body.replace(/[0-9]/g, "").length;
  const budget = { n: Math.min(2000, Math.floor(2 ** letters / 1000)) };
  if (budget.n < 1) return null;
  const chars = [...body];
  // Le résultat doit rester en casse mélangée : sinon il n'a plus de somme de contrôle et passerait toujours.
  const ok = (b: string) => b !== b.toLowerCase() && b !== b.toUpperCase() && !!check(`0x${b}`);
  const positions = chars.map((c, i) => (HEX_ALT[c] ? i : -1)).filter((i) => i >= 0);
  const c = [...chars];
  for (let n = 1; n <= 2; n++) {
    const combos = (start: number, picked: number[]): string | null => {
      if (picked.length === n) {
        if (budget.n-- <= 0) return null;
        for (const i of picked) c[i] = HEX_ALT[chars[i]][0];
        const cand = c.join("");
        for (const i of picked) c[i] = chars[i];
        return ok(cand) ? cand : null;
      }
      for (let p = start; p < positions.length && budget.n > 0; p++) {
        const r = combos(p + 1, [...picked, positions[p]]);
        if (r) return r;
      }
      return null;
    };
    const r = combos(0, []);
    if (r) return r;
  }
  return null;
}

const found = (s: string, corrected: boolean): FoundAddress | null => {
  const d = check(s);
  // Une adresse Solana n'a pas de somme de contrôle : toute suite de 32 octets est « valide ».
  // Elle n'est donc retenue que lue telle quelle, jamais obtenue par correction ou recollage hasardeux.
  if (d?.chain === "solana" && corrected) return null;
  return d ? { chain: d.chain, address: d.address, verified: true, corrected } : null;
};

/** Variantes d'un jeton : d'abord tel quel, puis corrections de caractères ambigus, contrôlées par la somme de contrôle. */
function resolve(read: string, deep: boolean): FoundAddress | null {
  // « 0 » initial perdu à la lecture (bord de l'image) : « x » suivi de 40 caractères.
  const token = /^x/i.test(read) && read.length === 41 ? `0${read}` : read;
  // 0x… : on corrige seulement les caractères impossibles en hexadécimal.
  if (/^[0O]x/i.test(token)) {
    const body = token
      .slice(2)
      .replace(/[Oo]/g, "0")
      .replace(/[lIi|]/g, "1")
      .replace(/[Ss]/g, "5")
      .replace(/[g]/g, "9")
      .replace(/[G]/g, "6");
    if (!/^[0-9a-fA-F]{40}$/.test(body)) return null;
    const mixed = /[a-f]/.test(body) && /[A-F]/.test(body);
    const exact = check(`0x${body}`);
    if (exact)
      return {
        chain: exact.chain,
        address: exact.address,
        verified: mixed,
        corrected: body !== token.slice(2) || token !== read,
      };
    // Casse mélangée mais somme de contrôle fausse : la lecture s'est trompée de caractère (« B » lu « 8 »…).
    // Jamais de repli « tout en minuscules » : il produirait une adresse fausse présentée comme plausible.
    const fixed = mixed ? fixEip55(body) : null;
    const d = fixed ? check(`0x${fixed}`) : null;
    return d ? { chain: d.chain, address: d.address, verified: true, corrected: true } : null;
  }

  const direct = found(token, false);
  if (direct) return direct;

  // bech32 (bc1…, ltc1…) : « 1 » souvent lu « l », minuscules, et caractères hors alphabet bech32.
  const b32 = /^(bc|ltc)[1lI|i]/i.exec(token);
  if (b32) {
    const hrp = `${b32[1].toLowerCase()}1`;
    const altOf = (c: string) =>
      alts(c)
        .map((a) => a.toLowerCase())
        .filter((a) => a !== c && BECH32.includes(a));
    const attempt = (rest: string, n: number): FoundAddress | null => {
      const fixed = hrp + rest.toLowerCase().replace(/o/g, "0").replace(/[1i|]/g, "l").replace(/b/g, "6");
      const d = found(fixed, fixed !== token);
      if (d) return d;
      if (!deep) return null;
      const r = search([...fixed], hrp.length, altOf, { n });
      return r ? found(r, true) : null;
    };
    const rest = token.slice(b32[0].length);
    const first = attempt(rest, MAX_TRIES);
    if (first || !deep) return first;
    // Caractère doublé à la lecture (« qg » pour « q ») : bc1q… fait 42 ou 62 caractères.
    for (const v of undouble(rest, 2)) {
      const d = attempt(v, 300);
      if (d) return d;
    }
    for (const v of respell(rest.toLowerCase())) {
      const d = attempt(v, 80);
      if (d) return d;
    }
    return null;
  }

  // base58 (1…, 3…, T…, L…, M…) : 0, O, I et l n'existent pas : remplacements forcés, puis essais.
  const forced = token.replace(/[0O]/g, "o").replace(/[Il]/g, "1");
  const altOf = (c: string) => alts(c).filter((a) => !/[0OIl]/.test(a));
  const tryOne = (t: string, n = MAX_TRIES): FoundAddress | null => {
    const d = found(t, true);
    if (d || !deep) return d;
    const r = search([...t], 1, altOf, { n });
    return r ? found(r, true) : null;
  };
  const first = tryOne(forced);
  if (first || !deep) return first;
  // Caractère doublé à la lecture : une adresse TRON fait 34 caractères, une adresse bitcoin 26 à 35.
  const max = /^T/.test(forced) ? forced.length - 34 : 2;
  const variants: [string, number][] = [
    ...(max > 0 ? undouble(token, max) : []).map((v): [string, number] => [v, 300]),
    ...respell(token).map((v): [string, number] => [v, 80]),
  ];
  for (const [v, n] of variants) {
    const d = tryOne(v.replace(/[0O]/g, "o").replace(/[Il|]/g, "1"), n);
    if (d) return d;
  }
  return null;
}

const LIKELY = /^(0x|[0O]x|x[0-9a-f]{40}$|bc[1lI|i]|ltc[1lI|i]|[13LMT])/i;

export function addressesFromText(text: string): FoundAddress[] {
  // Jetons alphanumériques, dans l'ordre de lecture (les retours à la ligne peuvent couper une adresse).
  const seq = text
    .split(/[^0-9A-Za-z|\]]+/)
    .filter(Boolean)
    .map((t) => t.replace(/[|\]]/g, "l"));
  const out = new Map<string, FoundAddress>();
  // Un mot ordinaire (« Montant », « TRANSFERT », « 2026 ») ne justifie pas la recherche de corrections, coûteuse :
  // il faut au moins un morceau qui mêle chiffres et lettres, ou des majuscules au milieu.
  const wordlike = (t: string) => /^([A-Z]?[a-z]+|[A-Z]+|\d+)$/.test(t);
  const consider = (cand: string, deep: boolean, pieces: string[]) => {
    if (cand.length < 25 || cand.length > 90 || !LIKELY.test(cand)) return false;
    const r = resolve(cand, deep);
    // Solana (sans somme de contrôle) : 43 ou 44 caractères, et jamais un mot ordinaire recollé à la suite
    // (« …DivfNa » + « Elle » formerait sinon une fausse adresse).
    if (r?.chain === "solana" && (cand.length < 43 || pieces.slice(1).some(wordlike))) return false;
    // … ni une adresse à somme de contrôle suivie de lettres collées (« …DivfNa » + « E11eremet ») : on garde l'adresse.
    if (r?.chain === "solana")
      for (let k = 25; k < cand.length; k++) {
        const head = found(cand.slice(0, k), false);
        if (head && head.chain !== "solana") {
          if (!out.has(head.address.toLowerCase())) out.set(head.address.toLowerCase(), head);
          return true;
        }
      }
    if (r && !out.has(r.address.toLowerCase())) out.set(r.address.toLowerCase(), r);
    return !!r;
  };
  for (let i = 0; i < seq.length; i++) {
    if (seq[i].length < 3) continue;
    let cand = "";
    let deep = false;
    const pieces: string[] = [];
    // Le jeton seul, puis recollé aux 3 suivants (adresse coupée en fin de ligne ou par des espaces).
    for (let span = 0; span < 5 && i + span < seq.length; span++) {
      cand += seq[i + span];
      pieces.push(seq[i + span]);
      deep ||= !wordlike(seq[i + span]);
      if (cand.length > 90) break;
      if (consider(cand, deep, pieces)) break;
    }
  }
  return [...out.values()];
}
