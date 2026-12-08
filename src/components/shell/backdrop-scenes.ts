/**
 * Fond animé de l'accueil, dessiné au canevas, sans bibliothèque ni fichier externe : le « réseau vivant ».
 * Un réseau d'adresses ; un parcours tiré au hasard (de gauche à droite ou de haut en bas, jamais deux fois le même
 * de suite) s'allume saut après saut, aux couleurs de certitude de l'outil (établi, probable, hypothèse), jusqu'à
 * l'arrivée. Décoratif : aucune donnée réelle.
 */

const C = {
  inn: "#6fbf94",
  out: "#df917b",
  hy: "#b0a0e4",
  ink: "#f3f2ee",
  mut: "#b9b7b0",
  bd: "#3a3f48",
  pr: "#8eaaff",
  et: "#93b4ec",
  pb: "#d9b662",
};
const TAU = Math.PI * 2;

type G = CanvasRenderingContext2D;

/** Couleur #rrggbb + opacité (0 à 1) en #rrggbbaa. */
export function alpha(c: string, a: number): string {
  return c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");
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

type Node = { x: number; y: number; p: number; hub: boolean };
type Edge = { a: number; b: number };
/** Sens du parcours : de gauche à droite (« h ») ou de haut en bas (« v »). */
type Dir = "h" | "v";
export type NetState = {
  W: number;
  H: number;
  top: number;
  cols: number;
  rows: number;
  n: Node[];
  e: Edge[];
  /** Parcours en cours (indices des nœuds), son sens, son départ (s) et sa durée (s). */
  tr: number[];
  dir: Dir;
  t0: number;
  dur: number;
};

const SPEED = 1.5; // sauts par seconde
const HOLD = 4; // pause à l'arrivée puis effacement (s)

/**
 * Réseau d'adresses : une grille brouillée (graine fixe), chaque adresse reliée à ses deux plus proches voisines,
 * quelques plateformes (carrés) à quatre. Le parcours est tiré au hasard à chaque tour (voir nextTrace).
 */
export function initNet(W: number, H: number, top: number): NetState {
  const r = rng(11);
  const m = 22;
  const h = H - top - 2 * m;
  const N = Math.max(20, Math.min(72, Math.round((W * H) / 17000)));
  const cols = Math.max(4, Math.round(Math.sqrt((N * (W - 2 * m)) / h)));
  const rows = Math.max(4, Math.ceil(N / cols));
  const n: Node[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      n.push({
        x: m + ((i + 0.2 + r() * 0.6) / cols) * (W - 2 * m),
        y: top + m + ((j + 0.2 + r() * 0.6) / rows) * h,
        p: r() * TAU,
        hub: r() < 0.07,
      });
  const keys = new Set<string>();
  const e: Edge[] = [];
  const d2 = (u: Node, v: Node) => (u.x - v.x) ** 2 + (u.y - v.y) ** 2;
  n.forEach((u, i) =>
    n
      .map((v, j) => [j, d2(u, v)] as const)
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, u.hub ? 4 : 2)
      .forEach(([j]) => {
        const k = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!keys.has(k)) {
          keys.add(k);
          e.push({ a: i, b: j });
        }
      }),
  );
  const S: NetState = { W, H, top, cols, rows, n, e, tr: [], dir: "h", t0: 0, dur: 0 };
  nextTrace(S, 0, Math.random);
  return S;
}

/**
 * Nouveau parcours, au hasard : sens tiré (gauche → droite ou haut → bas), départ sur un bord, arrivée sur le
 * bord opposé, chemin de lien en lien (plus court chemin sur des longueurs légèrement tirées au sort), jamais
 * identique au précédent. Sur grand écran, il évite de passer derrière le titre.
 */
export function nextTrace(S: NetState, t: number, rand: () => number): void {
  const { W, H, top, n } = S;
  const prev = S.tr.join(",");
  const mid = top + (H - top) / 2;
  const behindTitle = (v: Node) => W >= 1000 && ((v.x - W / 2) / (W * 0.24)) ** 2 + ((v.y - mid) / ((H - top) * 0.32)) ** 2 < 1;
  const adj = n.map(() => [] as number[]);
  for (const e of S.e) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  for (let attempt = 0; attempt < 12; attempt++) {
    const dir: Dir = rand() < 0.5 ? "h" : "v";
    const pos = (u: Node) => (dir === "h" ? u.x : u.y);
    const lo = dir === "h" ? W / S.cols : top + (H - top) / S.rows;
    const hi = dir === "h" ? W - W / S.cols : H - (H - top) / S.rows;
    const starts = n.map((u, i) => [i, u] as const).filter(([, u]) => pos(u) < lo);
    const ends = n.map((u, i) => [i, u] as const).filter(([, u]) => pos(u) > hi);
    if (!starts.length || !ends.length) continue;
    const from = starts[Math.floor(rand() * starts.length)][0];
    const to = ends[Math.floor(rand() * ends.length)][0];
    const jitter = S.e.map(() => 0.7 + rand() * 0.9);
    const w = new Map<string, number>();
    S.e.forEach((e, k) => w.set(`${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`, jitter[k]));
    const dist = n.map(() => Infinity);
    const back = n.map(() => -1);
    const done = n.map(() => false);
    dist[from] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n.length; i++) if (!done[i] && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) u = i;
      if (u === -1 || u === to) break;
      done[u] = true;
      for (const v of adj[u]) {
        const len = Math.hypot(n[u].x - n[v].x, n[u].y - n[v].y);
        const c = len * (w.get(`${Math.min(u, v)}-${Math.max(u, v)}`) ?? 1) * (pos(n[v]) < pos(n[u]) ? 1.8 : 1) * (behindTitle(n[v]) ? 4 : 1);
        if (dist[u] + c < dist[v]) {
          dist[v] = dist[u] + c;
          back[v] = u;
        }
      }
    }
    if (back[to] === -1) continue;
    const tr: number[] = [];
    for (let v = to; v !== -1; v = back[v]) tr.unshift(v);
    if (tr.join(",") === prev) continue;
    S.tr = tr;
    S.dir = dir;
    S.t0 = t;
    S.dur = (tr.length - 1) / SPEED + HOLD;
    return;
  }
  // Aucun chemin trouvé (réseau coupé) : on garde le précédent, en le relançant.
  S.t0 = t;
  S.dur = Math.max(1, S.tr.length - 1) / SPEED + HOLD;
}

/** Nœud ordinaire : petit cercle creux ; plateforme : carré arrondi. */
function node(g: G, x: number, y: number, hub: boolean, stroke: string, lw: number) {
  g.fillStyle = "#15171b";
  g.strokeStyle = stroke;
  g.lineWidth = lw;
  g.beginPath();
  if (hub) {
    const s = 6;
    g.moveTo(x - s + 2, y - s);
    g.arcTo(x + s, y - s, x + s, y + s, 2);
    g.arcTo(x + s, y + s, x - s, y + s, 2);
    g.arcTo(x - s, y + s, x - s, y - s, 2);
    g.arcTo(x - s, y - s, x + s, y - s, 2);
    g.closePath();
  } else g.arc(x, y, 3.5, 0, TAU);
  g.fill();
  g.stroke();
}

export function drawNet(g: G, t: number, S: NetState) {
  if (t >= S.t0 + S.dur) nextTrace(S, t, Math.random);
  const P = S.n.map((u) => [u.x + Math.sin(t * 0.3 + u.p) * 2, u.y + Math.cos(t * 0.27 + u.p * 1.3) * 2] as const);
  g.lineWidth = 1;
  g.strokeStyle = alpha(C.bd, 0.95);
  g.beginPath();
  for (const e of S.e) {
    g.moveTo(P[e.a][0], P[e.a][1]);
    g.lineTo(P[e.b][0], P[e.b][1]);
  }
  g.stroke();
  S.n.forEach((u, i) => node(g, P[i][0], P[i][1], u.hub, alpha(C.mut, 0.45), 1.2));

  const tr = S.tr;
  const hops = tr.length - 1;
  const ph = (t - S.t0) * SPEED;
  const fade = ph > hops + 2 * SPEED ? Math.max(0, 1 - (ph - hops - 2 * SPEED) / (2 * SPEED)) : 1;
  const tone = (h: number) => (h < hops * 0.45 ? C.et : h < hops * 0.75 ? C.pb : C.hy);
  g.lineWidth = 2.4;
  g.lineCap = "round";
  for (let h = 0; h < hops; h++) {
    if (ph <= h) break;
    const a = P[tr[h]];
    const b = P[tr[h + 1]];
    const k = Math.min(1, ph - h);
    const c = tone(h);
    const x = a[0] + (b[0] - a[0]) * k;
    const y = a[1] + (b[1] - a[1]) * k;
    g.strokeStyle = alpha(c, fade);
    g.setLineDash(c === C.hy ? [5, 5] : c === C.pb ? [10, 5] : []);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(x, y);
    g.stroke();
    if (k < 1) {
      glow(g, x, y, 16, c);
      dot(g, x, y, 3, C.ink);
    }
  }
  g.setLineDash([]);
  tr.forEach((i, h) => {
    if (ph < h) return;
    const last = h === hops;
    node(g, P[i][0], P[i][1], S.n[i].hub, alpha(last ? C.inn : h === 0 ? C.out : tone(Math.max(0, h - 1)), fade), 2);
    if (last) {
      g.strokeStyle = alpha(C.inn, fade * 0.6);
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(P[i][0], P[i][1], 12, 0, TAU);
      g.stroke();
    }
  });
}
