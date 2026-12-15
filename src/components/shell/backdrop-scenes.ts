/**
 * Fond animé de l'accueil, dessiné au canevas, sans bibliothèque ni fichier externe : le « réseau vivant ».
 * Un réseau d'adresses ; des parcours tirés au hasard (de gauche à droite ou de haut en bas) s'allument saut après
 * saut, aux couleurs de certitude de l'outil (établi, probable, hypothèse), jusqu'à l'arrivée. Deux parcours en
 * général, trois au plus, lancés à des moments tirés au sort et le plus souvent dans des sens croisés. En fond, un
 * trafic discret : de petits paquets vont de lien en lien, chaque adresse s'éclaire un instant quand l'un d'eux
 * arrive, et les nœuds respirent. Décoratif : aucune donnée réelle.
 */

const C = {
  inn: "#6fbf94",
  out: "#df917b",
  hy: "#b0a0e4",
  ink: "#f3f2ee",
  mut: "#b9b7b0",
  bd: "#3e434c",
  pr: "#8eaaff",
  et: "#93b4ec",
  pb: "#d9b662",
};
const TAU = Math.PI * 2;

type G = CanvasRenderingContext2D;

/** Couleur #rrggbb + opacité (0 à 1) en #rrggbbaa. */
export function alpha(c: string, a: number): string {
  return (
    c +
    Math.round(Math.max(0, Math.min(1, a)) * 255)
      .toString(16)
      .padStart(2, "0")
  );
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

function glow(g: G, x: number, y: number, r: number, c: string, a = 0.55) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, alpha(c, a));
  q.addColorStop(1, alpha(c, 0));
  g.fillStyle = q;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

type Node = { x: number; y: number; p: number; hub: boolean };
type Edge = { a: number; b: number };
/** Sens du parcours : de gauche à droite (« h ») ou de haut en bas (« v »). */
export type Dir = "h" | "v";
/** Un parcours : ses nœuds (indices), son sens, son départ (s) et sa durée (s). */
export type Trace = { tr: number[]; dir: Dir; t0: number; dur: number };
export type NetState = {
  W: number;
  H: number;
  top: number;
  cols: number;
  rows: number;
  n: Node[];
  e: Edge[];
  /** Parcours affichés en ce moment (trois au plus). */
  traces: Trace[];
  /** Moment (s) où un nouveau parcours peut partir. */
  next: number;
  /** Dernier parcours terminé, pour ne pas le rejouer aussitôt. */
  last: string;
  /** Trafic de fond : paquets en route sur un lien (de « from » vers « to »), départ et durée (s). */
  pk: Packet[];
  /** Dernier passage d'un paquet sur chaque nœud (s), pour le faire briller un instant. */
  lit: number[];
};
/** Un paquet du trafic de fond. */
export type Packet = { from: number; to: number; t0: number; dur: number };

const SPEED = 1.5; // sauts par seconde
const HOLD = 4; // pause à l'arrivée puis effacement (s)
export const MAX_TRACES = 3;
/** Un paquet de trafic de fond pour environ 4 adresses. */
const PK_PER_NODE = 1 / 4;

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
  // Les plus proches voisines laissent parfois des îlots (bandes verticales sur grand écran) : on les relie par
  // le lien le plus court entre deux îlots, jusqu'à ce que tout le réseau se tienne (les parcours de gauche à
  // droite deviennent toujours possibles).
  const root = n.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const x of e) root[find(x.a)] = find(x.b);
  for (;;) {
    let best: [number, number, number] | null = null;
    for (let i = 0; i < n.length; i++)
      for (let j = i + 1; j < n.length; j++) {
        if (find(i) === find(j)) continue;
        const d = d2(n[i], n[j]);
        if (!best || d < best[2]) best = [i, j, d];
      }
    if (!best) break;
    e.push({ a: best[0], b: best[1] });
    root[find(best[0])] = find(best[1]);
  }
  const S: NetState = { W, H, top, cols, rows, n, e, traces: [], next: 0, last: "", pk: [], lit: n.map(() => -99) };
  stepTraces(S, 0, Math.random);
  return S;
}

/**
 * Fait vivre les parcours à l'instant t : retire ceux qui sont finis, en lance un nouveau quand c'est l'heure
 * (tout de suite s'il n'y en a plus aucun), trois au plus. Le nouveau part le plus souvent dans le sens contraire
 * d'un parcours en cours, pour qu'ils se croisent. Le plus souvent deux à l'écran, brièvement un ou trois.
 */
export function stepTraces(S: NetState, t: number, rand: () => number): void {
  S.traces = S.traces.filter((T) => {
    if (t < T.t0 + T.dur) return true;
    S.last = T.tr.join(",");
    return false;
  });
  if (S.traces.length >= MAX_TRACES || (S.traces.length > 0 && t < S.next)) return;
  const cur = S.traces[S.traces.length - 1];
  const dir: Dir | undefined = cur ? (rand() < 0.75 ? (cur.dir === "h" ? "v" : "h") : cur.dir) : undefined;
  const avoid = new Set([S.last, ...S.traces.map((T) => T.tr.join(","))]);
  const T = pickTrace(S, t, rand, dir, avoid);
  if (T) S.traces.push(T);
  // Le suivant remplace le prochain parcours qui s'achève (le deuxième à finir s'ils sont trois), à quelques
  // secondes près : avant, brièvement trois parcours ; après, brièvement un seul. Seul à l'écran, il attend un
  // tiers à deux tiers du parcours en cours ; au tout début, le deuxième suit vite le premier.
  const rem = S.traces.map((x) => x.t0 + x.dur - t).sort((x, y) => x - y);
  const gap = rem.length >= 2 ? rem[rem.length - 2] - (rand() * 3 - 1) : (T?.dur ?? 8) * (0.35 + rand() * 0.3);
  S.next = t + (t === 0 ? 1.2 : Math.max(1, gap));
}

/**
 * Trafic de fond à l'instant t : chaque paquet parcourt son lien en 1,2 à 2,6 s ; à l'arrivée, le nœud s'éclaire
 * et le paquet repart le plus souvent vers un voisin (jamais en arrière), sinon il disparaît. Il en part de
 * nouveaux, d'adresses tirées au sort, pour garder à peu près le même nombre (un pour quatre adresses).
 */
export function stepPackets(S: NetState, t: number, rand: () => number): void {
  const adj = S.n.map(() => [] as number[]);
  for (const e of S.e) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  const go = (from: number, t0: number, not = -1): Packet | null => {
    const nb = adj[from].filter((v) => v !== not);
    if (!nb.length) return null;
    return { from, to: nb[Math.floor(rand() * nb.length)], t0, dur: 1.2 + rand() * 1.4 };
  };
  const out: Packet[] = [];
  for (const p of S.pk) {
    if (t < p.t0 + p.dur) {
      out.push(p);
      continue;
    }
    S.lit[p.to] = p.t0 + p.dur;
    const q = rand() < 0.7 ? go(p.to, p.t0 + p.dur, p.from) : null;
    if (q && t < q.t0 + q.dur) out.push(q);
  }
  const want = Math.max(3, Math.round(S.n.length * PK_PER_NODE));
  // Au plus deux nouveaux départs par image, pour qu'ils s'échelonnent.
  for (let k = 0; out.length < want && k < 2; k++) {
    const q = go(Math.floor(rand() * S.n.length), t - rand() * (S.pk.length ? 0 : 2));
    if (q) out.push(q);
  }
  S.pk = out;
}

/**
 * Nouveau parcours, au hasard : sens imposé ou tiré (gauche → droite ou haut → bas), départ sur un bord, arrivée
 * sur le bord opposé, chemin de lien en lien (plus court chemin sur des longueurs légèrement tirées au sort),
 * différent des parcours à éviter. Il peut passer derrière le titre (atténué par le voile) : plus de place pour le
 * trajet. `null` si aucun chemin n'est trouvé (réseau coupé).
 */
export function pickTrace(
  S: NetState,
  t: number,
  rand: () => number,
  want?: Dir,
  avoid: Set<string> = new Set(),
): Trace | null {
  const { W, H, top, n } = S;
  const adj = n.map(() => [] as number[]);
  for (const e of S.e) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  for (let attempt = 0; attempt < 12; attempt++) {
    const dir: Dir = want ?? (rand() < 0.5 ? "h" : "v");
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
        const c = len * (w.get(`${Math.min(u, v)}-${Math.max(u, v)}`) ?? 1) * (pos(n[v]) < pos(n[u]) ? 1.8 : 1);
        if (dist[u] + c < dist[v]) {
          dist[v] = dist[u] + c;
          back[v] = u;
        }
      }
    }
    if (back[to] === -1) continue;
    const tr: number[] = [];
    for (let v = to; v !== -1; v = back[v]) tr.unshift(v);
    if (avoid.has(tr.join(","))) continue;
    return { tr, dir, t0: t, dur: (tr.length - 1) / SPEED + HOLD };
  }
  return null;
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
  stepTraces(S, t, Math.random);
  stepPackets(S, t, Math.random);
  const P = S.n.map((u) => [u.x + Math.sin(t * 0.3 + u.p) * 3, u.y + Math.cos(t * 0.27 + u.p * 1.3) * 3] as const);
  g.lineWidth = 1;
  g.strokeStyle = alpha(C.bd, 0.95);
  g.beginPath();
  for (const e of S.e) {
    g.moveTo(P[e.a][0], P[e.a][1]);
    g.lineTo(P[e.b][0], P[e.b][1]);
  }
  g.stroke();
  // Trafic de fond : le lien emprunté s'éclaire faiblement derrière le paquet.
  g.lineWidth = 1.2;
  for (const p of S.pk) {
    const k = Math.max(0, Math.min(1, (t - p.t0) / p.dur));
    const [a, b] = [P[p.from], P[p.to]];
    const x = a[0] + (b[0] - a[0]) * k;
    const y = a[1] + (b[1] - a[1]) * k;
    const q = g.createLinearGradient(a[0], a[1], x, y);
    q.addColorStop(0, alpha(C.pr, 0));
    q.addColorStop(1, alpha(C.pr, 0.5));
    g.strokeStyle = q;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(x, y);
    g.stroke();
    glow(g, x, y, 9, C.pr, 0.5);
    dot(g, x, y, 1.8, alpha(C.ink, 0.85));
  }
  // Nœuds : ils respirent, et brillent un instant au passage d'un paquet.
  S.n.forEach((u, i) => {
    const flash = Math.max(0, 1 - (t - S.lit[i]) / 1.2);
    if (flash > 0) glow(g, P[i][0], P[i][1], 13, C.pr, 0.4 * flash);
    const c = flash > 0.05 ? C.pr : C.mut;
    node(g, P[i][0], P[i][1], u.hub, alpha(c, 0.46 + 0.1 * Math.sin(t * 0.9 + u.p) + flash * 0.4), 1.2);
  });
  for (const T of S.traces) drawTrace(g, t, S, T, P);
}

/** Un parcours : les liens s'allument saut après saut, un point lumineux en tête, puis tout s'efface en fondu. */
function drawTrace(g: G, t: number, S: NetState, T: Trace, P: (readonly [number, number])[]) {
  const tr = T.tr;
  const hops = tr.length - 1;
  const ph = (t - T.t0) * SPEED;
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
