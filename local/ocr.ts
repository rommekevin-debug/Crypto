// Lecture de texte (Tesseract) sans aucun fichier externe : moteur, modèle et worker sont embarqués dans ce fichier HTML.
let url: string | null = null;

function embedded(id: string): string {
  const el = document.getElementById(id);
  if (!el?.textContent) throw new Error("Module de lecture de texte absent de ce fichier.");
  return el.textContent.trim();
}

export function localOcrWorkerUrl(): string {
  if (url) return url;
  const shim = `
(function () {
  function bytes(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  var core = ${JSON.stringify(embedded("kf-ocr-core"))};
  importScripts(URL.createObjectURL(new Blob([bytes(core)], { type: "text/javascript" })));
  var lang = ${JSON.stringify(embedded("kf-ocr-eng"))};
  var realFetch = self.fetch;
  self.fetch = function (u) {
    if (String(u).indexOf("eng.traineddata.gz") >= 0) return Promise.resolve(new Response(bytes(lang)));
    return realFetch.apply(self, arguments);
  };
})();
`;
  url = URL.createObjectURL(new Blob([shim, "\n", atob(embedded("kf-ocr-worker"))], { type: "text/javascript" }));
  return url;
}
