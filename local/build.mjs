import * as esbuild from "esbuild";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const L = (p) => resolve(root, "local", p);
const alias = {
  "next/link": L("shims/next-link.tsx"),
  "next/navigation": L("shims/next-navigation.ts"),
  "next/dynamic": L("shims/next-dynamic.tsx"),
  "next/headers": L("shims/next-headers.ts"),
  "next/server": L("shims/next-server.ts"),
  "server-only": L("shims/empty.ts"),
  "node:crypto": L("shims/node-crypto.ts"),
};

const plugin = {
  name: "local",
  setup(b) {
    // Icônes des réseaux et jetons (public/crypto) : embarquées dans le fichier en data URI.
    b.onResolve({ filter: /^@\/lib\/crypto-src$/ }, () => ({ path: "crypto-src", namespace: "crypto-icons" }));
    b.onLoad({ filter: /.*/, namespace: "crypto-icons" }, () => {
      const dir = resolve(root, "public/crypto");
      const map = Object.fromEntries(
        readdirSync(dir)
          .filter((f) => f.endsWith(".svg"))
          .map((f) => [f.slice(0, -4), "data:image/svg+xml;base64," + readFileSync(resolve(dir, f)).toString("base64")]),
      );
      return { contents: `const M = ${JSON.stringify(map)}; export const cryptoSrc = (n) => M[n] ?? "";`, loader: "js" };
    });
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: resolve(root, "src"), kind: a.kind }));
    b.onResolve({ filter: /connexion\/actions$/ }, () => ({ path: L("shims/connexion-actions.ts") }));
    b.onResolve({ filter: /\.css$/ }, (a) => ({ path: a.path, namespace: "skip-css" }));
    b.onLoad({ filter: /.*/, namespace: "skip-css" }, () => ({ contents: "", loader: "js" }));
  },
};

const r = await esbuild.build({
  entryPoints: [L("entry.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["chrome110", "firefox115", "safari16"],
  minify: true,
  legalComments: "none",
  jsx: "automatic",
  alias,
  inject: [L("shims/globals.ts")],
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [plugin],
  loader: { ".json": "json" },
  logLevel: "warning",
  logOverride: { "unsupported-dynamic-import": "silent" },
  tsconfig: resolve(root, "tsconfig.json"),
});
const js = r.outputFiles[0].text;
const css = readFileSync(L("out/app.css"), "utf8") + "\n" + readFileSync(resolve(root, "node_modules/@xyflow/react/dist/style.css"), "utf8");
const icon = readFileSync(resolve(root, "src/app/icon.svg"));
const tpl = readFileSync(L("template.html"), "utf8");
const ocr = readFileSync(L("out/ocr.html"), "utf8");
const html = tpl
  .replace("/*CSS*/", () => css)
  .replace("<!--OCR-->", () => ocr)
  .replace("ICON", () => "data:image/svg+xml;base64," + icon.toString("base64"))
  .replace("/*JS*/", () => js.replace(/<\/script/gi, "<\\/script"));
writeFileSync(L("out/Kryptoflux-local.html"), html);
console.log("JS", (js.length / 1024).toFixed(0), "Ko — HTML", (html.length / 1024 / 1024).toFixed(1), "Mo");
