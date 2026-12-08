/**
 * Fond animé de l'accueil, dessiné au canevas, sans bibliothèque ni fichier externe : le « réseau vivant ».
 * Une constellation d'adresses ; le parcours s'allume saut après saut, aux couleurs de certitude de l'outil
 * (établi, probable, hypothèse), jusqu'à une plateforme. Décoratif : aucune donnée réelle.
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
export type NetState = { n: Node[]; e: { a: number; b: number; p: number }[]; tr: number[] };

/**
 * Réseau : adresses tirées au sort (graine fixe) sur toute la largeur, chacune reliée à ses trois plus proches
 * voisines, et quelques « plateformes » reliées à davantage d'adresses. Le parcours suivi est le plus court
 * chemin, de lien en lien, d'une adresse au bord gauche jusqu'à une plateforme au bord droit.
 */
export function initNet(W: number, H: number, top: number): NetState {
  const r = rng(11);
  const N = Math.max(34, Math.min(130, Math.round((W * H) / 9000)));
  const m = 18;
  const y0 = top + m;
  const h = H - top - 2 * m;
  const mid = top + (H - top) / 2;
  const n: Node[] = [
    { x: m + 6, y: mid + (r() - 0.5) * h * 0.3, p: r() * TAU, hub: false },
    { x: W - m - 6, y: mid + (r() - 0.5) * h * 0.3, p: r() * TAU, hub: true },
  ];
  // Tirage en grille légèrement brouillée : l'écran est couvert sans trou ni amas.
  const cols = Math.max(4, Math.round(Math.sqrt((N * (W - 2 * m)) / h)));
  const rows = Math.max(3, Math.ceil(N / cols));
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      n.push({
        x: m + ((i + 0.15 + r() * 0.7) / cols) * (W - 2 * m),
        y: y0 + ((j + 0.15 + r() * 0.7) / rows) * h,
        p: r() * TAU,
        hub: r() < 0.06,
      });
  const E = new Map<string, { a: number; b: number; p: number }>();
  const add = (a: number, b: number) => {
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!E.has(k)) E.set(k, { a, b, p: r() });
  };
  const d2 = (u: Node, v: Node) => (u.x - v.x) ** 2 + (u.y - v.y) ** 2;
  n.forEach((u, i) =>
    n
      .map((v, j) => [j, d2(u, v)] as const)
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, u.hub ? 6 : 3)
      .forEach(([j]) => add(i, j)),
  );
  const edges = [...E.values()];
  const behindTitle = (v: Node) => W >= 1000 && ((v.x - W / 2) / (W * 0.24)) ** 2 + ((v.y - mid) / ((H - top) * 0.32)) ** 2 < 1;
  // Plus court chemin (Dijkstra) du nœud de gauche (0) au nœud de droite (1), en longueur de liens.
  const adj = n.map(() => [] as number[]);
  for (const e of edges) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  const dist = n.map(() => Infinity);
  const prev = n.map(() => -1);
  const done = n.map(() => false);
  dist[0] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n.length; i++) if (!done[i] && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) u = i;
    if (u === -1 || u === 1) break;
    done[u] = true;
    for (const v of adj[u]) {
      // Surcoût pour les liens qui reculent (le parcours avance vers la droite) et, sur grand écran, pour ceux
      // qui passent derrière le titre (masqué par son voile) : le parcours le contourne et reste visible.
      const w = Math.sqrt(d2(n[u], n[v])) * (n[v].x < n[u].x ? 1.6 : 1) * (behindTitle(n[v]) ? 4 : 1);
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
      }
    }
  }
  let tr: number[] = [];
  if (prev[1] !== -1) for (let v = 1; v !== -1; v = prev[v]) tr.unshift(v);
  else {
    // Réseau coupé en deux (rare) : on avance de proche en proche vers la droite en posant les liens manquants.
    tr = [0];
    while (tr[tr.length - 1] !== 1) {
      const u = n[tr[tr.length - 1]];
      const next = n.map((v, j) => [j, v] as const).filter(([, v]) => v.x > u.x + 4).sort((a, b) => d2(a[1], u) - d2(b[1], u))[0];
      const j = next ? next[0] : 1;
      add(tr[tr.length - 1], j);
      tr.push(j);
    }
  }
  return { n, e: [...E.values()], tr };
}

export function drawNet(g: G, t: number, S: NetState) {
  const P = S.n.map((u, i) => (i < 2 ? ([u.x, u.y] as const) : ([u.x + Math.sin(t * 0.35 + u.p) * 5, u.y + Math.cos(t * 0.3 + u.p * 1.3) * 5] as const)));
  g.lineWidth = 1;
  for (const e of S.e) {
    const a = P[e.a];
    const b = P[e.b];
    g.strokeStyle = alpha(C.bd, 0.9);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    const u = (t * 0.12 + e.p) % 1;
    dot(g, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1.3, alpha(C.et, 0.45));
  }
  S.n.forEach((u, i) => {
    const [x, y] = P[i];
    if (u.hub) {
      g.strokeStyle = alpha(C.mut, 0.5);
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(x, y, 5.5, 0, TAU);
      g.stroke();
    }
    dot(g, x, y, u.hub ? 3 : 2.2, alpha(C.mut, 0.55));
  });
  // Parcours : environ un saut et demi par seconde, puis une pause à l'arrivée et un effacement.
  const tr = S.tr;
  const hops = tr.length - 1;
  const speed = 1.5;
  const T = hops / speed + 4;
  const ph = (t % T) * speed;
  const fade = ph > hops + 2 * speed ? Math.max(0, 1 - (ph - hops - 2 * speed) / (2 * speed)) : 1;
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
      glow(g, x, y, 18, c);
      dot(g, x, y, 3, C.ink);
    }
  }
  g.setLineDash([]);
  tr.forEach((i, h) => {
    if (ph < h) return;
    const [x, y] = P[i];
    const last = h === hops;
    g.strokeStyle = alpha(last ? C.inn : h === 0 ? C.out : C.pr, fade);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, last ? 9 : 6, 0, TAU);
    g.stroke();
    dot(g, x, y, 3, alpha(C.ink, fade));
    if (last) dot(g, x, y, 5, alpha(C.inn, fade));
  });
}
