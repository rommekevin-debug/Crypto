/**
 * Index des adresses publiées par les plateformes elles-mêmes (preuves de réserves officielles).
 *
 * Usage : npx tsx scripts/import-platforms.mts <dossier de sortie>
 *         [--binance fichier.zip] [--okx fichier.zip] [--kucoin fichier.pdf]   (fichiers déjà téléchargés)
 *
 * Lancé chaque semaine par GitHub Actions (.github/workflows/platforms.yml), qui publie le résultat
 * sur la branche « donnees-plateformes ». Sans fichier fourni, le script ouvre la page officielle de
 * chaque plateforme dans un navigateur (Playwright) et clique sur le bouton de téléchargement, comme
 * le ferait une personne. Aucune interface privée n'est appelée.
 *
 * Sources (vérifiées le 2026-12-10) :
 * - Binance : https://www.binance.com/en/proof-of-reserves → « Download All Address » (zip) :
 *   adresses de dépôt des clients (≈ 12 millions) et portefeuilles de la plateforme.
 * - OKX : https://www.okx.com/en-us/proof-of-reserves/download → fichier CSV des adresses
 *   (≈ 680 000, chacune signée « I am an OKX address »), sans distinction dépôt / portefeuille.
 * - KuCoin : https://www.kucoin.com/proof-of-reserves → « Download File » : rapport d'audit
 *   (PDF, Hacken) listant les portefeuilles vérifiés de la plateforme.
 * Bitget, Bybit, Gate, HTX, MEXC : aucune liste d'adresses publiée (vérifié le 2026-12-10).
 *
 * Sortie : manifest.json + t/000.bin … t/fff.bin (voir src/lib/platforms/format.ts).
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { detectAddress } from "../src/lib/chains/detect";
import {
  KEY_BYTES,
  type PlatformKind,
  type PlatformsManifest,
  platformKey,
  platformsManifestSchema,
  RECORD_BYTES,
  SHARD_COUNT,
  shardName,
} from "../src/lib/platforms/format";

const args = process.argv.slice(2);
const outDir = args[0];
if (!outDir || outDir.startsWith("--"))
  throw new Error(
    "Usage : npx tsx scripts/import-platforms.mts <dossier de sortie> [--binance f.zip] [--okx f.zip] [--kucoin f.pdf]",
  );
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i > 0 ? args[i + 1] : undefined;
};

const BINANCE_PAGE = "https://www.binance.com/en/proof-of-reserves";
const OKX_PAGE = "https://www.okx.com/en-us/proof-of-reserves/download";
const KUCOIN_PAGE = "https://www.kucoin.com/proof-of-reserves";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

const CODES: PlatformsManifest["codes"] = [
  { code: 1, platform: "Binance", kind: "depot", source: "binance-por" },
  { code: 2, platform: "Binance", kind: "portefeuille", source: "binance-por" },
  { code: 3, platform: "OKX", kind: "plateforme", source: "okx-por" },
  { code: 4, platform: "KuCoin", kind: "portefeuille", source: "kucoin-por" },
];
const code = (platform: string, kind: PlatformKind) =>
  CODES.find((c) => c.platform === platform && c.kind === kind)!.code;

const work = mkdtempSync(join(tmpdir(), "kryptoflux-plateformes-"));
const now = new Date().toISOString();

/* ------------------------------ Index en mémoire ------------------------------ */

// Par tranche : valeurs (clé de 40 bits × 256 + code), exactes en nombre flottant (48 bits < 53).
const shards: Float64Array[] = Array.from({ length: SHARD_COUNT }, () => new Float64Array(64));
const sizes = new Uint32Array(SHARD_COUNT);

function addKey(key: string, c: number) {
  const h = createHash("sha256").update(key).digest();
  const s = (h[0] << 4) | (h[1] >> 4);
  let v = 0;
  for (let i = 0; i < KEY_BYTES; i++) v = v * 256 + h[2 + i];
  v = v * 256 + c;
  if (sizes[s] === shards[s].length) {
    const bigger = new Float64Array(shards[s].length * 2);
    bigger.set(shards[s]);
    shards[s] = bigger;
  }
  shards[s][sizes[s]++] = v;
}

const EVM = /^0x[0-9a-fA-F]{40}$/;
/** Adresse d'un réseau lisible par Kryptoflux, sous forme canonique ; null sinon (réseau non pris en charge). */
function canonical(raw: string): string | null {
  const a = raw.trim().replace(/^"|"$/g, "");
  if (EVM.test(a)) return a.toLowerCase();
  const d = detectAddress(a);
  return d.ok ? platformKey(d.address) : null;
}

/* ------------------------------ Lecture des fichiers ------------------------------ */

async function* zipLines(zip: string, member: string): AsyncGenerator<string> {
  const p = spawn("unzip", ["-p", zip, member], { stdio: ["ignore", "pipe", "inherit"] });
  for await (const line of createInterface({ input: p.stdout, crlfDelay: Infinity })) yield line;
}

const zipMembers = (zip: string) =>
  execFileSync("unzip", ["-Z1", zip], { encoding: "utf8", maxBuffer: 1 << 24 })
    .split("\n")
    .filter((m) => m && !m.includes("__MACOSX") && /\.csv$/i.test(m));

async function fileSha256(path: string): Promise<string> {
  const h = createHash("sha256");
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return h.digest("hex");
}

/** Ajoute la colonne « address » d'un CSV ; renvoie le nombre d'adresses retenues. */
async function readCsv(lines: AsyncIterable<string>, headerStart: RegExp, c: number): Promise<number> {
  let col = -1;
  let n = 0;
  for await (const line of lines) {
    if (col < 0) {
      if (headerStart.test(line)) col = line.split(",").findIndex((h) => h.trim().toLowerCase() === "address");
      continue;
    }
    const key = canonical(line.split(",")[col] ?? "");
    if (!key) continue;
    addKey(key, c);
    n++;
  }
  if (col < 0) throw new Error("Colonne « address » introuvable : le format du fichier a changé.");
  return n;
}

/* ------------------------------ Téléchargements ------------------------------ */

type Browser = {
  newContext: (o: object) => Promise<{ newPage: () => Promise<Page>; close: () => Promise<void> }>;
  close: () => Promise<void>;
};
type Page = {
  goto: (u: string, o: object) => Promise<unknown>;
  waitForTimeout: (ms: number) => Promise<void>;
  waitForEvent: (
    e: "download",
    o: object,
  ) => Promise<{ saveAs: (p: string) => Promise<void>; suggestedFilename: () => string; url: () => string }>;
  getByText: (t: string) => { first: () => { click: () => Promise<void> } };
  $$eval: <T>(sel: string, fn: (els: Element[]) => T) => Promise<T>;
};
let browser: Browser | null = null;

async function openPage(url: string) {
  if (!browser) {
    const pw = (await import("playwright" as string)) as { chromium: { launch: () => Promise<Browser> } };
    browser = await pw.chromium.launch();
  }
  const ctx = await browser.newContext({ acceptDownloads: true, userAgent: UA });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle", timeout: 90_000 }).catch(() => undefined);
  await page.waitForTimeout(3000);
  return { page, close: () => ctx.close() };
}

/** Clique sur le bouton de téléchargement de la page officielle et enregistre le fichier. */
async function clickDownload(url: string, text: string): Promise<{ path: string; name: string }> {
  const { page, close } = await openPage(url);
  try {
    const dl = page.waitForEvent("download", { timeout: 120_000 });
    await page.getByText(text).first().click();
    const d = await dl;
    const name = d.suggestedFilename();
    const path = join(work, name);
    await d.saveAs(path);
    console.log(`  téléchargé : ${d.url()}`);
    return { path, name };
  } finally {
    await close();
  }
}

async function download(url: string, name: string): Promise<string> {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok || !res.body) throw new Error(`${url} : HTTP ${res.status}`);
  const path = join(work, name);
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(path));
  return path;
}

const ymd = (s: string) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const sources: PlatformsManifest["sources"] = [];

/* ------------------------------ 1. Binance ------------------------------ */
{
  console.log("Binance…");
  const file = opt("binance")
    ? { path: opt("binance")!, name: opt("binance")!.split("/").pop()! }
    : await clickDownload(BINANCE_PAGE, "Download All Address");
  let deposits = 0;
  let wallets = 0;
  for (const m of zipMembers(file.path)) {
    const isDeposit = /deposit/i.test(m);
    const n = await readCsv(
      zipLines(file.path, m),
      /(^|,)address(,|$)/i,
      code("Binance", isDeposit ? "depot" : "portefeuille"),
    );
    if (isDeposit) deposits += n;
    else wallets += n;
    console.log(`  ${m} : ${n}`);
  }
  if (deposits < 1_000_000 || wallets < 500)
    throw new Error(`Binance : ${deposits} dépôts, ${wallets} portefeuilles : import interrompu (format modifié ?)`);
  const date = /(\d{8})/.exec(file.name)?.[1];
  sources.push({
    id: "binance-por",
    name: "Binance — preuve de réserves (liste officielle)",
    url: BINANCE_PAGE,
    publishedAt: date ? ymd(date) : null,
    fetchedAt: now,
    count: deposits + wallets,
    sha256: await fileSha256(file.path),
  });
}

/* ------------------------------ 2. OKX ------------------------------ */
{
  console.log("OKX…");
  let path = opt("okx");
  let name = path?.split("/").pop() ?? "";
  if (!path) {
    const { page, close } = await openPage(OKX_PAGE);
    const links = await page.$$eval("a", (as) =>
      as.map((a) => (a as HTMLAnchorElement).href).filter((h) => /\/por\/chain\/por_csv_\d+.*\.zip$/.test(h)),
    );
    await close();
    const url = links.sort().reverse()[0];
    if (!url) throw new Error("OKX : lien du fichier introuvable sur la page officielle.");
    name = url.split("/").pop()!;
    console.log(`  téléchargé : ${url}`);
    path = await download(url, name);
  }
  let n = 0;
  for (const m of zipMembers(path))
    n += await readCsv(zipLines(path, m), /^coin,type,network/i, code("OKX", "plateforme"));
  if (n < 100_000) throw new Error(`OKX : seulement ${n} adresses : import interrompu (format modifié ?)`);
  console.log(`  ${n} adresses`);
  const date = /por_csv_(\d{8})/.exec(name)?.[1];
  sources.push({
    id: "okx-por",
    name: "OKX — preuve de réserves (liste officielle, adresses signées)",
    url: OKX_PAGE,
    publishedAt: date ? ymd(date) : null,
    fetchedAt: now,
    count: n,
    sha256: await fileSha256(path),
  });
}

/* ------------------------------ 3. KuCoin ------------------------------ */
{
  console.log("KuCoin…");
  const path = opt("kucoin") ?? (await clickDownload(KUCOIN_PAGE, "Download File")).path;
  const text = execFileSync("pdftotext", [path, "-"], { encoding: "utf8", maxBuffer: 1 << 26 });
  // Les longues adresses sont coupées sur deux lignes dans le PDF : on recolle les morceaux hexadécimaux.
  const lines = text.split("\n").map((l) => l.trim());
  const found = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    let a = lines[i];
    if (/^0x[0-9a-f]+$/i.test(a) && a.length < 42 && /^[0-9a-f]+$/i.test(lines[i + 1] ?? "")) a += lines[++i];
    if (!/^[0-9A-Za-z:]{25,}$/.test(a)) continue;
    const key = canonical(a);
    if (key) found.add(key);
  }
  for (const k of found) addKey(k, code("KuCoin", "portefeuille"));
  if (found.size < 50)
    throw new Error(`KuCoin : seulement ${found.size} adresses : import interrompu (format modifié ?)`);
  console.log(`  ${found.size} adresses`);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{2}) (\d{4})/.exec(text);
  const publishedAt = m ? `${m[3]}-${String(months.indexOf(m[1]) + 1).padStart(2, "0")}-${m[2]}` : null;
  sources.push({
    id: "kucoin-por",
    name: "KuCoin — rapport de preuve de réserves (Hacken)",
    url: KUCOIN_PAGE,
    publishedAt,
    fetchedAt: now,
    count: found.size,
    sha256: createHash("sha256").update(readFileSync(path)).digest("hex"),
  });
}

if (browser) await (browser as Browser).close();

/* ------------------------------ Écriture ------------------------------ */

mkdirSync(join(outDir, "t"), { recursive: true });
let total = 0;
for (let s = 0; s < SHARD_COUNT; s++) {
  const vals = shards[s].subarray(0, sizes[s]).sort();
  const out = Buffer.alloc(vals.length * RECORD_BYTES);
  let n = 0;
  let prev = -1;
  for (const v of vals) {
    if (v === prev) continue; // même adresse, même source : une seule fois
    prev = v;
    let x = v;
    for (let i = RECORD_BYTES - 1; i >= 0; i--) {
      out[n * RECORD_BYTES + i] = x % 256;
      x = Math.floor(x / 256);
    }
    n++;
  }
  total += n;
  writeFileSync(join(outDir, "t", `${shardName(s)}.bin`), out.subarray(0, n * RECORD_BYTES));
}
const manifest = platformsManifestSchema.parse({
  version: 1,
  generatedAt: now,
  shardBits: 12,
  recordBytes: RECORD_BYTES,
  codes: CODES,
  sources,
  total,
});
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
console.log(`Total : ${total} enregistrements → ${outDir}`);
