// Copie dans public/ocr les fichiers de reconnaissance de texte (Tesseract, Apache-2.0) :
// ils sont servis par le site lui-même, aucun CDN n'est contacté. Lancé avant `dev` et `build`.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const tess = dirname(require.resolve("tesseract.js/package.json"));
const core = dirname(require.resolve("tesseract.js-core/package.json", { paths: [tess] }));
const eng = dirname(require.resolve("@tesseract.js-data/eng/package.json"));
const out = join(process.cwd(), "public", "ocr");
mkdirSync(out, { recursive: true });
const files = [
  [join(tess, "dist", "worker.min.js"), "worker.min.js"],
  ...["relaxedsimd-lstm", "simd-lstm", "lstm"].map((v) => [join(core, `tesseract-core-${v}.wasm.js`), `tesseract-core-${v}.wasm.js`]),
  [join(eng, "4.0.0_best_int", "eng.traineddata.gz"), "eng.traineddata.gz"],
];
for (const [from, name] of files) copyFileSync(from, join(out, name));
console.log(`OCR : ${files.length} fichiers copiés dans public/ocr`);
