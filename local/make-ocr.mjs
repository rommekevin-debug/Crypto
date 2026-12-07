import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const nm = (p) => resolve(root, "node_modules", p);
const b64 = (p) => readFileSync(nm(p)).toString("base64");
const tag = (id, data) => `<script type="text/plain" id="${id}">${data}</script>`;
writeFileSync(
  resolve(root, "local/out/ocr.html"),
  [
    tag("kf-ocr-worker", b64("tesseract.js/dist/worker.min.js")),
    tag("kf-ocr-core", b64("tesseract.js/node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js")),
    tag("kf-ocr-eng", b64("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz")),
  ].join("\n"),
);
console.log("OCR embarqué");
