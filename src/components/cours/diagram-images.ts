import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { createElement } from "react";
import type { DiagramId } from "@/lib/help/course";
import { standaloneSvg } from "@/lib/export/diagram-palette";
import type { JpegImage } from "@/lib/pdf/writer";
import { DIAGRAMS } from "./diagrams";

/** Échelle du dessin : 360 unités → 1080 pixels, soit environ 200 points par pouce dans le PDF. */
const SCALE = 3;

function markupOf(id: DiagramId): string {
  const host = document.createElement("div");
  const root = createRoot(host);
  flushSync(() => root.render(createElement(DIAGRAMS[id])));
  const svg = host.querySelector("svg")?.outerHTML ?? "";
  root.unmount();
  return svg;
}

async function rasterize(svg: string, width: number, height: number): Promise<JpegImage> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Dessin impossible.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
    if (!blob) throw new Error("Image vide.");
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Dessine les schémas demandés en JPEG (thème clair), pour l'export PDF. Un schéma qui échoue est
 * simplement absent : le PDF écrit alors sa légende à la place.
 */
export async function diagramImages(ids: Iterable<DiagramId>): Promise<Partial<Record<DiagramId, JpegImage>>> {
  const out: Partial<Record<DiagramId, JpegImage>> = {};
  for (const id of new Set(ids)) {
    try {
      const s = standaloneSvg(markupOf(id), SCALE);
      if (s) out[id] = await rasterize(s.svg, s.width, s.height);
    } catch {
      // Légende à la place du schéma.
    }
  }
  return out;
}
