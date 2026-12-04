"use client";

import { addressesFromText, type FoundAddress } from "@/lib/chains/text-extract";

/**
 * Reconnaissance de texte dans le téléphone (Tesseract, Apache-2.0). Les fichiers du moteur
 * (≈ 4 Mo) et du modèle de lecture (≈ 3 Mo) sont servis par le site (dossier /ocr), puis gardés
 * en cache par le navigateur : aucune image ni aucun texte ne quitte l'appareil.
 */

type Worker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
let worker: Promise<Worker> | null = null;
let onProgress: ((p: number, step: string) => void) | null = null;

function getWorker(): Promise<Worker> {
  worker ??= import("tesseract.js").then(({ createWorker }) =>
    createWorker("eng", 1, {
      workerPath: "/ocr/worker.min.js",
      corePath: "/ocr",
      langPath: "/ocr",
      workerBlobURL: false,
      logger: (m: { status: string; progress: number }) => {
        const step = m.status.startsWith("recognizing") ? "Lecture du texte" : "Préparation du lecteur (la première fois seulement)";
        onProgress?.(m.progress, step);
      },
    }),
  );
  worker.catch(() => {
    worker = null;
  });
  return worker;
}

/** Zone de l'image à lire, en fractions (0 à 1) de la largeur et de la hauteur. */
export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Image (ou zone de l'image) → deux versions à lire, de la même taille :
 * - « gris » : niveaux de gris, inversée si fond sombre (captures d'écran nettes) ;
 * - « seuil » : noir et blanc par seuil local (photo de papier ou d'écran : grain, éclairage inégal, flou).
 */
function prepare(img: ImageBitmap, zone?: Zone): { gris: HTMLCanvasElement; seuil: HTMLCanvasElement } {
  const sx = Math.round((zone?.x ?? 0) * img.width);
  const sy = Math.round((zone?.y ?? 0) * img.height);
  const sw = Math.max(1, Math.round((zone?.w ?? 1) * img.width));
  const sh = Math.max(1, Math.round((zone?.h ?? 1) * img.height));
  const target = zone ? 1200 : 1600;
  const scale = Math.min(zone ? 5 : 3, Math.max(1, target / sw), 3200 / Math.max(sw, sh));
  const W = Math.round(sw * scale);
  const H = Math.round(sh * scale);
  const make = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const gris = make();
  const ctx = gris.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H);
  const px = d.data;
  const n = W * H;
  const g = new Uint8ClampedArray(n);
  let sum = 0;
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const v = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    g[j] = v;
    sum += v;
  }
  // Texte toujours foncé sur fond clair (captures en mode sombre inversées).
  if (sum / n < 110) for (let j = 0; j < n; j++) g[j] = 255 - g[j];
  for (let i = 0, j = 0; j < n; i += 4, j++) px[i] = px[i + 1] = px[i + 2] = g[j];
  ctx.putImageData(d, 0, 0);

  // Seuil local : un point est du texte s'il est nettement plus sombre que la moyenne de son voisinage.
  const box = (src: Uint8ClampedArray, r: number): Float32Array => {
    const ii = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let row = 0;
      for (let x = 0; x < W; x++) {
        row += src[y * W + x];
        ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + row;
      }
    }
    const out = new Float32Array(n);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r);
      const y1 = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(W, x + r + 1);
        const s = ii[y1 * (W + 1) + x1] - ii[y0 * (W + 1) + x1] - ii[y1 * (W + 1) + x0] + ii[y0 * (W + 1) + x0];
        out[y * W + x] = s / ((y1 - y0) * (x1 - x0));
      }
    }
    return out;
  };
  const smooth = Uint8ClampedArray.from(box(g, 1));
  const mean = box(smooth, Math.max(8, Math.round(Math.max(W, H) / (zone ? 60 : 40))));
  const gap = 12;
  const seuil = make();
  const sctx = seuil.getContext("2d")!;
  const sd = sctx.createImageData(W, H);
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const v = smooth[j] < mean[j] - gap ? 0 : 255;
    sd.data[i] = sd.data[i + 1] = sd.data[i + 2] = v;
    sd.data[i + 3] = 255;
  }
  sctx.putImageData(sd, 0, 0);
  return { gris, seuil };
}

export interface ReadResult {
  found: FoundAddress[];
  /** Texte lu (pour sélection ou correction à la main). */
  text: string;
}

const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Lit les adresses d'une image, ou d'une zone encadrée par l'enquêteur.
 * Zone encadrée : on lit un bloc de texte, puis une seule ligne, avec les seuls caractères possibles dans une adresse.
 */
export async function readAddresses(img: ImageBitmap, progress: (p: number, step: string) => void, zone?: Zone): Promise<ReadResult> {
  onProgress = progress;
  try {
    const w = await getWorker();
    const { gris, seuil } = prepare(img, zone);
    // Essais successifs, du plus courant au plus robuste ; arrêt dès qu'une adresse valide est trouvée.
    const tries: [HTMLCanvasElement, string][] = zone
      ? [
          [seuil, "6"],
          [gris, "6"],
          [seuil, "11"],
        ]
      : [
          [gris, "3"],
          [seuil, "3"],
          [seuil, "11"],
          [gris, "11"],
        ];
    let shown = "";
    for (const [canvas, psm] of tries) {
      await w.setParameters({ tessedit_pageseg_mode: psm as never, tessedit_char_whitelist: zone ? CHARS : "" });
      const { data } = await w.recognize(canvas);
      const text = data.text.trim();
      // Texte proposé à la correction : la lecture en noir et blanc, en général la plus propre.
      if (canvas === seuil && !shown) shown = text;
      const found = addressesFromText(text);
      if (found.length) return { found, text };
    }
    return { found: [], text: shown };
  } finally {
    onProgress = null;
  }
}
