"use client";

import type * as Ort from "onnxruntime-web";
import { addressesFromText, type FoundAddress } from "@/lib/chains/text-extract";

/**
 * Reconnaissance de texte dans le téléphone : modèles PP-OCRv5 (PaddleOCR, Apache-2.0) exécutés par
 * ONNX Runtime Web (MIT, WebAssembly). Les fichiers du moteur et des modèles (≈ 26 Mo) sont servis par
 * le site (dossier /ocr, voir scripts/copy-ocr.mjs) puis gardés sur l'appareil : aucune image ni aucun
 * texte ne quitte le téléphone.
 *
 * Deux modèles :
 * 1. la détection repère chaque ligne de texte, même penchée (photo d'un papier, d'un écran) ;
 * 2. la reconnaissance lit chaque ligne repérée, une par une.
 * Seules les adresses dont la somme de contrôle est juste sont proposées (voir text-extract.ts).
 */

/** Dossier des fichiers de lecture, servis par le site lui-même. */
const BASE = "/ocr/";
const FILES = {
  wasm: "ort-wasm-simd-threaded.wasm.gz",
  det: "PP-OCRv5_mobile_det_infer.ort",
  rec: "PP-OCRv5_mobile_rec_infer.onnx",
  dict: "ppocrv5_dict.txt",
} as const;
/** Taille approximative des fichiers, pour la barre de progression du premier chargement. */
const SIZES = { wasm: 3_800_000, det: 4_900_000, rec: 16_600_000, dict: 75_000 };

type OrtModule = typeof Ort;
type Progress = (p: number, step: string) => void;

const PREPARE = "Préparation du lecteur (la première fois seulement)";

/** Télécharge un fichier de lecture en signalant chaque morceau reçu (barre de progression). */
async function download(name: string, onBytes: (n: number) => void): Promise<Uint8Array> {
  const res = await fetch(BASE + name);
  if (!res.ok || !res.body) throw new Error(`Fichier de lecture manquant : ${name}`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    onBytes(value.length);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

interface Engine {
  ort: OrtModule;
  det: Ort.InferenceSession;
  rec: Ort.InferenceSession;
  dict: string[];
}
let engine: Promise<Engine> | null = null;
let onProgress: Progress | null = null;

function getEngine(): Promise<Engine> {
  engine ??= (async () => {
    const total = SIZES.wasm + SIZES.det + SIZES.rec + SIZES.dict;
    let got = 0;
    const tick = (n: number) => {
      got += n;
      onProgress?.(Math.min(0.99, got / total), PREPARE);
    };
    // Module chargé tel quel depuis /ocr, sans empaquetage : il charge lui-même ses fichiers voisins.
    const ort: OrtModule = await import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ `${BASE}ort.wasm.min.mjs`
    );
    ort.env.logLevel = "error";
    ort.env.wasm.wasmPaths = BASE;
    // Plusieurs cœurs seulement si la page est isolée (en-têtes COOP/COEP, voir next.config.ts).
    ort.env.wasm.numThreads = globalThis.crossOriginIsolated
      ? Math.max(1, Math.min(4, navigator.hardwareConcurrency || 1))
      : 1;
    // Moteur WebAssembly servi compressé (≈ 4 Mo au lieu de 15), décompressé par le navigateur.
    const gz = await download(FILES.wasm, tick);
    ort.env.wasm.wasmBinary = await new Response(
      new Blob([gz as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
    const [detBytes, recBytes, dictBytes] = await Promise.all([
      download(FILES.det, tick),
      download(FILES.rec, tick),
      download(FILES.dict, tick),
    ]);
    const options: Ort.InferenceSession.SessionOptions = {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    };
    const det = await ort.InferenceSession.create(detBytes, options);
    const rec = await ort.InferenceSession.create(recBytes, options);
    const dict = new TextDecoder()
      .decode(dictBytes)
      .replace(/\r/g, "")
      .split("\n")
      .filter((l) => l.length);
    return { ort, det, rec, dict };
  })();
  engine.catch(() => {
    engine = null;
  });
  return engine;
}

/** Zone de l'image à lire, en fractions (0 à 1) de la largeur et de la hauteur. */
export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Ligne de texte repérée : rectangle orienté, en pixels de l'image lue. */
interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Angle de la ligne, en radians. */
  a: number;
}

function context(W: number, H: number): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Dessin impossible sur cet appareil.");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

/**
 * Détection des lignes (modèle DB) : carte de probabilité « texte / pas texte », puis un rectangle
 * orienté par zone de texte (analyse en composantes principales), élargi comme le fait PaddleOCR.
 */
async function detect(e: Engine, img: ImageBitmap, limit: number): Promise<Box[]> {
  const side = Math.max(img.width, img.height);
  // Grande image : réduite à « limit » ; petite (capture en basse résolution, zone encadrée) : agrandie.
  const r0 = side > limit ? limit / side : Math.min(2, Math.max(1, 640 / side));
  const W = Math.max(32, Math.round((img.width * r0) / 32) * 32);
  const H = Math.max(32, Math.round((img.height * r0) / 32) * 32);
  const ctx = context(W, H);
  ctx.drawImage(img, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H).data;
  const n = W * H;
  const data = new Float32Array(3 * n);
  // Normalisation de l'entraînement, canaux dans l'ordre bleu, vert, rouge.
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++)
    for (let ch = 0; ch < 3; ch++) data[ch * n + i] = (px[i * 4 + 2 - ch] / 255 - mean[ch]) / std[ch];
  const out = await e.det.run({ [e.det.inputNames[0]]: new e.ort.Tensor("float32", data, [1, 3, H, W]) });
  const prob = out[e.det.outputNames[0]].data as Float32Array;

  const sx = img.width / W;
  const sy = img.height / H;
  const on = (q: number) => prob[q] > 0.3;
  const seen = new Uint8Array(n);
  const boxes: Box[] = [];
  const stack: number[] = [];
  for (let start = 0; start < n; start++) {
    if (seen[start] || !on(start)) continue;
    // Zone de texte : points voisins au-dessus du seuil.
    const pts: number[] = [];
    const push = (q: number) => {
      if (!seen[q] && on(q)) {
        seen[q] = 1;
        stack.push(q);
      }
    };
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!;
      pts.push(p);
      const x = p % W;
      if (x > 0) push(p - 1);
      if (x < W - 1) push(p + 1);
      if (p >= W) push(p - W);
      if (p < n - W) push(p + W);
    }
    if (pts.length < 10) continue;
    let mx = 0;
    let my = 0;
    let score = 0;
    for (const p of pts) {
      mx += (p % W) * sx;
      my += Math.floor(p / W) * sy;
      score += prob[p];
    }
    if (score / pts.length < 0.6) continue;
    mx /= pts.length;
    my /= pts.length;
    let cxx = 0;
    let cyy = 0;
    let cxy = 0;
    for (const p of pts) {
      const x = (p % W) * sx - mx;
      const y = Math.floor(p / W) * sy - my;
      cxx += x * x;
      cyy += y * y;
      cxy += x * y;
    }
    // Axe principal de la zone, ramené entre -45° et 45° (texte horizontal ou presque).
    let a = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
    if (a > Math.PI / 4) a -= Math.PI / 2;
    if (a < -Math.PI / 4) a += Math.PI / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    let u0 = Infinity;
    let u1 = -Infinity;
    let v0 = Infinity;
    let v1 = -Infinity;
    for (const p of pts) {
      const x = (p % W) * sx - mx;
      const y = Math.floor(p / W) * sy - my;
      const u = x * ux + y * uy;
      const v = y * ux - x * uy;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    let w = u1 - u0 + sx;
    let h = v1 - v0 + sy;
    if (Math.min(w, h) < 3 * sy) continue;
    // Élargissement (la carte de probabilité est plus étroite que le texte) : marge = aire × 1,5 / périmètre.
    const d = (w * h * 1.5) / (2 * (w + h));
    const cu = (u0 + u1) / 2;
    const cv = (v0 + v1) / 2;
    w += 2 * d;
    h += 2 * d;
    boxes.push({ cx: mx + cu * ux - cv * uy, cy: my + cu * uy + cv * ux, w, h, a });
  }
  return boxes;
}

/**
 * Lecture d'une ligne : redressée, ramenée à 48 points de haut, étirée en largeur si demandé
 * (des lettres identiques côte à côte, « rrr », sont alors mieux séparées), puis décodage CTC.
 */
async function recognize(e: Engine, img: ImageBitmap, b: Box, stretch: number): Promise<string> {
  const H = 48;
  const W = Math.max(16, Math.min(3200, Math.round((b.w * H * stretch) / b.h)));
  const ctx = context(W, H);
  ctx.translate(W / 2, H / 2);
  ctx.scale(W / b.w, H / b.h);
  ctx.rotate(-b.a);
  ctx.translate(-b.cx, -b.cy);
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, W, H).data;
  const n = W * H;
  const data = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) data[ch * n + i] = px[i * 4 + 2 - ch] / 127.5 - 1;
  const out = await e.rec.run({ [e.rec.inputNames[0]]: new e.ort.Tensor("float32", data, [1, 3, H, W]) });
  const t = out[e.rec.outputNames[0]];
  const [, T, C] = t.dims as number[];
  const p = t.data as Float32Array;
  let text = "";
  let last = 0;
  for (let i = 0; i < T; i++) {
    let best = 0;
    for (let k = 1; k < C; k++) if (p[i * C + k] > p[i * C + best]) best = k;
    // 0 : « rien » ; un même caractère répété sans « rien » entre deux n'est compté qu'une fois.
    if (best !== 0 && best !== last) text += e.dict[best - 1] ?? " ";
    last = best;
  }
  return text;
}

/** Une lecture complète : lignes repérées, rangées dans l'ordre de lecture, puis lues une à une. */
async function pass(
  e: Engine,
  img: ImageBitmap,
  limit: number,
  stretch: number,
  progress: (p: number) => void,
): Promise<string> {
  const boxes = (await detect(e, img, limit)).sort((p, q) => p.cy - q.cy);
  const rows: Box[][] = [];
  for (const b of boxes) {
    const row = rows.find((r) => Math.abs(r[0].cy - b.cy) < Math.min(r[0].h, b.h) * 0.5);
    if (row) row.push(b);
    else rows.push([b]);
  }
  const lines: string[] = [];
  let done = 0;
  for (const r of rows) {
    r.sort((p, q) => p.cx - q.cx);
    const parts: string[] = [];
    for (const b of r) {
      parts.push(await recognize(e, img, b, stretch));
      progress(++done / boxes.length);
    }
    lines.push(parts.join(" "));
  }
  return lines.join("\n");
}

export interface ReadResult {
  found: FoundAddress[];
  /** Texte lu (pour sélection ou correction à la main). */
  text: string;
}

/**
 * Lit les adresses d'une image, ou d'une zone encadrée par l'enquêteur. Si aucune adresse n'est trouvée :
 * relecture avec les lignes étirées, puis repérage en plus haute définition (petit texte sur une grande photo).
 */
export async function readAddresses(img: ImageBitmap, progress: Progress, zone?: Zone): Promise<ReadResult> {
  onProgress = progress;
  let area: ImageBitmap | null = null;
  try {
    const e = await getEngine();
    if (zone)
      area = await createImageBitmap(
        img,
        Math.round(zone.x * img.width),
        Math.round(zone.y * img.height),
        Math.max(1, Math.round(zone.w * img.width)),
        Math.max(1, Math.round(zone.h * img.height)),
      );
    const src = area ?? img;
    const steps: [number, number][] = [
      [960, 1],
      [960, 1.6],
    ];
    if (Math.max(src.width, src.height) > 1200) steps.push([1920, 1]);
    const found = new Map<string, FoundAddress>();
    let text = "";
    for (const [k, [limit, stretch]] of steps.entries()) {
      const step = k === 0 ? "Lecture du texte" : `Relecture plus attentive (${k}/${steps.length - 1})`;
      progress(0, step);
      const t = await pass(e, src, limit, stretch, (p) => progress(p, step));
      text ||= t;
      for (const f of addressesFromText(t))
        if (!found.has(f.address.toLowerCase())) found.set(f.address.toLowerCase(), f);
      if (found.size) return { found: [...found.values()], text: t };
    }
    return { found: [], text };
  } finally {
    area?.close();
    onProgress = null;
  }
}
