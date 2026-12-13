// Copie dans public/ocr les fichiers de reconnaissance de texte : moteur ONNX Runtime Web (MIT) et
// modèles PP-OCRv5 de PaddleOCR (Apache-2.0). Ils sont servis par le site lui-même, aucun CDN n'est
// contacté. Le moteur WebAssembly est compressé (gzip) : 4 Mo à télécharger au lieu de 15.
// Lancé avant `dev` et `build`.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const ort = join(process.cwd(), "node_modules", "onnxruntime-web", "dist");
const models = join(process.cwd(), "node_modules", "pdfmarkdown-ppocrv5-models");
const out = join(process.cwd(), "public", "ocr");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const files = [
  [join(ort, "ort.wasm.min.mjs"), "ort.wasm.min.mjs"],
  [join(ort, "ort-wasm-simd-threaded.mjs"), "ort-wasm-simd-threaded.mjs"],
  [join(models, "detection", "PP-OCRv5_mobile_det_infer.ort"), "PP-OCRv5_mobile_det_infer.ort"],
  [join(models, "recognition", "PP-OCRv5_mobile_rec_infer.onnx"), "PP-OCRv5_mobile_rec_infer.onnx"],
  [join(models, "recognition", "ppocrv5_dict.txt"), "ppocrv5_dict.txt"],
];
for (const [from, name] of files) copyFileSync(from, join(out, name));
writeFileSync(
  join(out, "ort-wasm-simd-threaded.wasm.gz"),
  gzipSync(readFileSync(join(ort, "ort-wasm-simd-threaded.wasm")), { level: 9 }),
);
console.log(`OCR : ${files.length + 1} fichiers copiés dans public/ocr`);
