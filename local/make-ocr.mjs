// Embarque dans le fichier HTML le moteur de lecture de texte (ONNX Runtime Web, MIT) et les modèles PP-OCRv5
// (PaddleOCR, Apache-2.0), en base64. Les modèles sont compressés (gzip) ; le moteur WebAssembly l'est déjà
// par scripts/copy-ocr.mjs du site.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
const root = resolve(import.meta.dirname, "..");
const ocr = (f) => readFileSync(resolve(root, "public/ocr", f));
const tag = (id, data) => `<script type="text/plain" id="${id}">${data.toString("base64")}</script>`;
const gz = (b) => gzipSync(b, { level: 9 });
writeFileSync(
  resolve(root, "local/out/ocr.html"),
  [
    tag("kf-ocr-ort", ocr("ort.wasm.min.mjs")),
    tag("kf-ocr-glue", ocr("ort-wasm-simd-threaded.mjs")),
    tag("kf-ocr-wasm", ocr("ort-wasm-simd-threaded.wasm.gz")),
    tag("kf-ocr-det", gz(ocr("PP-OCRv5_mobile_det_infer.ort"))),
    tag("kf-ocr-rec", gz(ocr("PP-OCRv5_mobile_rec_infer.onnx"))),
    tag("kf-ocr-dict", gz(ocr("ppocrv5_dict.txt"))),
  ].join("\n"),
);
console.log("OCR embarqué");
