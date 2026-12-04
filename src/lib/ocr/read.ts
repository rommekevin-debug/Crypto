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

/** Image → toile en niveaux de gris, agrandie si petite, inversée si fond sombre (mode sombre). */
function prepare(img: ImageBitmap): HTMLCanvasElement {
  const scale = Math.min(3, Math.max(1, 1600 / img.width), 3000 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = g;
    sum += g;
  }
  if (sum / (px.length / 4) < 110) for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 255 - px[i];
  ctx.putImageData(d, 0, 0);
  return c;
}

export async function readAddresses(img: ImageBitmap, progress: (p: number, step: string) => void): Promise<FoundAddress[]> {
  onProgress = progress;
  try {
    const w = await getWorker();
    const canvas = prepare(img);
    // Mise en page automatique, puis « texte épars » (captures d'écran d'applications) si rien n'est trouvé.
    for (const psm of ["3", "11"] as const) {
      await w.setParameters({ tessedit_pageseg_mode: psm as never });
      const { data } = await w.recognize(canvas);
      const found = addressesFromText(data.text);
      if (found.length) return found;
    }
    return [];
  } finally {
    onProgress = null;
  }
}
