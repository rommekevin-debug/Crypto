// Lecture de texte (modèles PP-OCRv5 de PaddleOCR, Apache-2.0, exécutés par ONNX Runtime Web, MIT) sans aucun
// fichier externe : moteur et modèles sont embarqués dans ce fichier HTML (base64, compressés en gzip, voir
// make-ocr.mjs). Rien n'est téléchargé.
import type * as Ort from "onnxruntime-web";

const IDS: Record<string, { id: string; gz: boolean }> = {
  // Le moteur WebAssembly reste compressé : la lecture le décompresse comme sur le site.
  "ort-wasm-simd-threaded.wasm.gz": { id: "kf-ocr-wasm", gz: false },
  "PP-OCRv5_mobile_det_infer.ort": { id: "kf-ocr-det", gz: true },
  "PP-OCRv5_mobile_rec_infer.onnx": { id: "kf-ocr-rec", gz: true },
  "ppocrv5_dict.txt": { id: "kf-ocr-dict", gz: true },
};

function bytes(id: string): Uint8Array {
  const el = document.getElementById(id);
  if (!el?.textContent) throw new Error("Module de lecture de texte absent de ce fichier.");
  const s = atob(el.textContent.trim());
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}

const gunzip = async (b: Uint8Array) =>
  new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());

export async function localOcrFile(name: string): Promise<Uint8Array> {
  const f = IDS[name];
  if (!f) throw new Error(`Fichier de lecture inconnu : ${name}`);
  const b = bytes(f.id);
  return f.gz ? gunzip(b) : b;
}

const moduleUrl = (id: string) => URL.createObjectURL(new Blob([bytes(id) as BlobPart], { type: "text/javascript" }));

let ort: Promise<typeof Ort> | null = null;
export function localOrt(): Promise<typeof Ort> {
  ort ??= (async () => {
    const m: typeof Ort = await import(/* webpackIgnore: true */ moduleUrl("kf-ocr-ort"));
    // Le module de liaison WebAssembly, lui aussi embarqué, est chargé depuis une adresse blob:.
    m.env.wasm.wasmPaths = { mjs: moduleUrl("kf-ocr-glue") };
    return m;
  })();
  return ort;
}
