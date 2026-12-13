/**
 * Import des étiquettes publiques dans src/data/labels.json.
 * Usage : npx tsx scripts/import-labels.mts
 * Lancé chaque semaine par GitHub Actions (.github/workflows/labels.yml) ; peut aussi être lancé à la main.
 *
 * Source : OFAC, liste SDN (Trésor américain) : domaine public, source officielle → « Établi », provenance vérifiée.
 * Petite (environ 1 000 adresses) et décisive, elle reste embarquée dans le site.
 * Les grandes listes communautaires (environ 150 000 adresses) sont publiées à part, en tranches :
 * voir scripts/import-community-labels.mts.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  type LabelRow,
  type LabelSource,
  type LabelsFile,
  labelsFileSchema,
  parseOfacSdn,
} from "../src/lib/labels/format";

const OFAC_URL = "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const now = new Date().toISOString();

async function get(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": "kryptoflux-import-labels" }, redirect: "follow" });
    if (res.ok) return res.text();
    if (attempt >= 3) throw new Error(`${url} : HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const sources: LabelSource[] = [];
const entries: LabelRow[] = [];

function add(source: Omit<LabelSource, "count">, rows: LabelRow[]) {
  sources.push({ ...source, count: rows.length });
  entries.push(...rows);
  console.log(`${source.name} : ${rows.length} étiquettes`);
}

// 1. OFAC SDN
{
  const xml = await get(OFAC_URL);
  const r = parseOfacSdn(xml);
  if (r.rows.length < 500)
    throw new Error(`OFAC : seulement ${r.rows.length} adresses extraites, import interrompu (format modifié ?)`);
  add(
    {
      id: "ofac-sdn",
      name: "OFAC — liste SDN (Trésor américain)",
      url: OFAC_URL,
      licence: "Domaine public (gouvernement fédéral américain)",
      fetchedAt: now,
      publishedAt: r.publishedAt,
      sha256: sha(xml),
      certainty: "etabli",
      provenanceVerified: true,
      note:
        "Personne ou entité désignée par l'OFAC. Une désignation américaine n'est pas une décision de justice française : vérifier aussi les mesures de gel de l'UE et de la France." +
        (r.rejected.length ? ` ${r.rejected.length} adresse(s) de la liste écartée(s) car invalide(s).` : ""),
    },
    r.rows,
  );
  for (const x of r.rejected) console.warn(`  écartée : ${x.currency} ${x.value} (uid ${x.uid})`);
}

// Tri stable : les différences d'un import à l'autre restent lisibles dans l'historique Git.
entries.sort((a, b) => (a[0] + a[1] + a[4]).localeCompare(b[0] + b[1] + b[4]));
const file: LabelsFile = labelsFileSchema.parse({ version: 1, generatedAt: now, sources, entries });
const out = `{"version":1,"generatedAt":${JSON.stringify(file.generatedAt)},"sources":${JSON.stringify(file.sources, null, 1)},"entries":[\n${file.entries.map((e) => JSON.stringify(e)).join(",\n")}\n]}\n`;
writeFileSync(new URL("../src/data/labels.json", import.meta.url), out);
console.log(`Total : ${entries.length} étiquettes, ${sources.length} sources → src/data/labels.json`);
