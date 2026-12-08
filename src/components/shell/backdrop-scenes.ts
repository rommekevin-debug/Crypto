/**
 * Scènes animées du fond du site, dessinées au canevas, sans bibliothèque ni fichier externe.
 * - Registre : les blocs défilent comme les colonnes d'un registre ; dans chacun, la ligne suivie est
 *   surlignée et reliée au bloc suivant (accueil, en haut de page).
 * - Globe : un globe en points tourne ; des arcs relient des adresses, un paiement suivi brille en bleu.
 * Les empreintes et montants affichés sont décoratifs (tirés d'un hachage fixe), pas des données réelles.
 */

const C = {
  card: "#1f2227",
  ink: "#f3f2ee",
  mut: "#b9b7b0",
  bd: "#3a3f48",
  pr: "#8eaaff",
  et: "#93b4ec",
  pb: "#d9b662",
};
const TAU = Math.PI * 2;

type G = CanvasRenderingContext2D;
type Vec = [number, number, number];

/** Couleur #rrggbb + opacité (0 à 1) en #rrggbbaa. */
export function alpha(c: string, a: number): string {
  return c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");
}

/** Hachage entier déterministe de deux entiers. */
export function hash2(a: number, b: number): number {
  let x = Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (x ^ (x >>> 16)) >>> 0;
}

/** Suite hexadécimale déterministe de n caractères. */
export function hexOf(a: number, b: number, n: number): string {
  let s = "";
  for (let k = 0; s.length < n; k++) s += hash2(a, b * 31 + k).toString(16).padStart(8, "0");
  return s.slice(0, n);
}

function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function dot(g: G, x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

function glow(g: G, x: number, y: number, r: number, c: string) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, alpha(c, 0.55));
  q.addColorStop(1, alpha(c, 0));
  g.fillStyle = q;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** Rectangle arrondi (sans roundRect, absent des anciens Safari). */
function rrect(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function bez(a: number, m: number, b: number, u: number, ya: number, yb: number): [number, number] {
  const v = 1 - u;
  return [v * v * v * a + 3 * v * v * u * m + 3 * v * u * u * m + u * u * u * b, v * v * v * ya + 3 * v * v * u * ya + 3 * v * u * u * yb + u * u * u * yb];
}

/** Registre : `top` = haut des colonnes (sous la barre du site). */
export function drawLedger(g: G, W: number, H: number, t: number, top: number) {
  const cw = 172;
  const rh = 22;
  const rows0 = top + 42;
  const n = Math.max(4, Math.floor((H - rows0 - 16) / rh));
  const pan = t * 16;
  const c0 = Math.floor(pan / cw) - 1;
  const c1 = c0 + Math.ceil(W / cw) + 2;
  const hr = (c: number) => hash2(c, 99) % n;
  const X = (c: number) => c * cw - pan + 8;
  const Y = (r: number) => rows0 + r * rh + rh / 2;
  g.font = "11px ui-monospace, Menlo, Consolas, monospace";
  g.textBaseline = "middle";
  for (let c = c0; c <= c1; c++) {
    const x = X(c);
    const f = Math.min(1, Math.min(x + cw, W - x) / 140);
    if (f <= 0) continue;
    g.globalAlpha = f;
    g.fillStyle = alpha(C.card, 0.7);
    g.strokeStyle = alpha(C.bd, 0.8);
    g.lineWidth = 1;
    rrect(g, x, top, cw - 14, H - top - 14, 10);
    g.fill();
    g.stroke();
    g.fillStyle = C.mut;
    g.fillText(`bloc ${979100 + c}`, x + 12, top + 18);
    for (let r = 0; r < n; r++) {
      const y = Y(r);
      const on = r === hr(c);
      if (on) {
        g.fillStyle = alpha(C.pr, 0.18);
        g.fillRect(x + 4, y - rh / 2 + 2, cw - 22, rh - 4);
      }
      g.fillStyle = on ? C.ink : alpha(C.mut, 0.42);
      g.fillText(`${hexOf(c, r, 6)}…${hexOf(c, r + 50, 4)}`, x + 12, y);
      g.fillStyle = on ? C.pr : alpha(C.mut, 0.3);
      g.fillText(((hash2(c, r) % 9000) / 1000).toFixed(3), x + cw - 62, y);
    }
  }
  g.globalAlpha = 1;
  g.lineWidth = 1.6;
  for (let c = c0; c < c1; c++) {
    const xa = X(c) + cw - 18;
    const ya = Y(hr(c));
    const xb = X(c + 1) + 4;
    const yb = Y(hr(c + 1));
    const xm = (xa + xb) / 2;
    g.strokeStyle = alpha(C.pr, 0.75);
    g.beginPath();
    g.moveTo(xa, ya);
    g.bezierCurveTo(xm, ya, xm, yb, xb, yb);
    g.stroke();
    const [px, py] = bez(xa, xm, xb, (t * 0.7 + c * 0.31) % 1, ya, yb);
    glow(g, px, py, 12, C.pr);
    dot(g, px, py, 2.4, C.ink);
  }
}

export type GlobeState = { P: Vec[]; arcs: [number, number][] };

/** Points du globe (répartis régulièrement, spirale de Fibonacci) et arcs entre douze « adresses ». */
export function initGlobe(): GlobeState {
  const N = 900;
  const P: Vec[] = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const q = Math.sqrt(1 - y * y);
    P.push([Math.cos(ga * i) * q, y, Math.sin(ga * i) * q]);
  }
  const r = rng(5);
  const hub = Array.from({ length: 12 }, () => Math.floor(r() * N));
  return { P, arcs: hub.map((h, i) => [h, hub[(i + 4) % 12]]) };
}

/** Globe centré en (cx, cy), de rayon R. */
export function drawGlobe(g: G, W: number, H: number, t: number, S: GlobeState) {
  const R = Math.min(W * 0.42, H * 0.42);
  const cx = W / 2;
  const cy = H / 2;
  const ro = t * 0.13;
  const ti = 0.38;
  const cr = Math.cos(ro);
  const sr = Math.sin(ro);
  const ct = Math.cos(ti);
  const st = Math.sin(ti);
  const pj = (v: Vec): Vec => {
    const x = v[0] * cr + v[2] * sr;
    const z = -v[0] * sr + v[2] * cr;
    return [cx + x * R, cy + (v[1] * ct - z * st) * R, v[1] * st + z * ct];
  };
  const halo = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.35);
  halo.addColorStop(0, alpha(C.pr, 0.08));
  halo.addColorStop(1, alpha(C.pr, 0));
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);
  g.fillStyle = C.et;
  for (const v of S.P) {
    const [x, y, z] = pj(v);
    g.globalAlpha = z > 0 ? 0.18 + 0.55 * z : 0.07;
    g.fillRect(x - 0.7, y - 0.7, 1.5, 1.5);
  }
  g.globalAlpha = 1;
  const slerp = (a: Vec, b: Vec, u: number, w: number): Vec => {
    const s = Math.sin(w);
    const k1 = Math.sin((1 - u) * w) / s;
    const k2 = Math.sin(u * w) / s;
    const l = 1 + 0.28 * Math.sin(Math.PI * u);
    return [(a[0] * k1 + b[0] * k2) * l, (a[1] * k1 + b[1] * k2) * l, (a[2] * k1 + b[2] * k2) * l];
  };
  S.arcs.forEach(([i, j], k) => {
    const a = S.P[i];
    const b = S.P[j];
    const w = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    if (w < 0.05) return;
    const c = k === 0 ? C.pr : k % 3 === 1 ? C.pb : C.et;
    g.lineWidth = k === 0 ? 2 : 1.2;
    let pv: Vec | null = null;
    for (let s = 0; s <= 40; s++) {
      const p = pj(slerp(a, b, s / 40, w));
      if (pv) {
        g.strokeStyle = alpha(c, p[2] > -0.1 ? (k === 0 ? 0.9 : 0.45) : 0.08);
        g.beginPath();
        g.moveTo(pv[0], pv[1]);
        g.lineTo(p[0], p[1]);
        g.stroke();
      }
      pv = p;
    }
    const p = pj(slerp(a, b, (t * 0.2 + k * 0.37) % 1, w));
    if (p[2] > -0.1) {
      glow(g, p[0], p[1], k === 0 ? 20 : 12, c);
      dot(g, p[0], p[1], k === 0 ? 3 : 2, C.ink);
    }
    for (const e of [a, b]) {
      const h = pj(e);
      if (h[2] > 0) {
        g.strokeStyle = alpha(c, 0.8);
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(h[0], h[1], 4, 0, TAU);
        g.stroke();
      }
    }
  });
}
