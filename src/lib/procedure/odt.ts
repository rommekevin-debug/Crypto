import type { Block, PvDoc } from "./doc";
import { zipStore } from "./zip";

/**
 * Rendu OpenDocument Texte (.odt) d'un PV : s'ouvre et se modifie dans LibreOffice, OnlyOffice ou Word.
 * Mise en page A4, police Arial 11, cartouche de la gendarmerie en tableau, signatures côte à côte.
 */

export const ODT_MIME = "application/vnd.oasis.opendocument.text";

const NS = [
  'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"',
  'xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"',
  'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"',
  'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"',
  'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"',
  'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"',
  'xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0"',
].join(" ");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texte → contenu de paragraphe ODF (retours à la ligne, espaces multiples, tabulations). */
function inline(s: string): string {
  return s
    .split("\n")
    .map((line) =>
      esc(line)
        .replace(/\t/g, "<text:tab/>")
        .replace(/ {2,}/g, (m) => ` <text:s text:c="${m.length - 1}"/>`),
    )
    .join("<text:line-break/>");
}

const p = (style: string, s: string) => `<text:p text:style-name="${style}">${inline(s)}</text:p>`;

function cell(content: string, style = "CB", span = 1): string {
  const covered = span > 1 ? "<table:covered-table-cell/>".repeat(span - 1) : "";
  const attr = span > 1 ? ` table:number-columns-spanned="${span}"` : "";
  return `<table:table-cell table:style-name="${style}" office:value-type="string"${attr}>${content}</table:table-cell>${covered}`;
}

function header(d: PvDoc): string {
  const h = d.header;
  const labels = ["Code unité", "N° P.V.", "Année", "N° dossier justice", "N° pièce", "N° feuillet"];
  const values = [h.codeUnite, h.numPv, h.annee, h.dossierJustice, h.piece];
  return [
    `<table:table table:name="Cartouche" table:style-name="T">`,
    `<table:table-column table:number-columns-repeated="6"/>`,
    `<table:table-row>${cell(p("HB", "GENDARMERIE NATIONALE"), "CN", 3)}${cell(p("HBR", h.cadre), "CN", 3)}</table:table-row>`,
    `<table:table-row>${cell(p("H", h.compagnie), "CN", 3)}${cell(p("HBR", h.title), "CN", 3)}</table:table-row>`,
    `<table:table-row>${labels.map((l) => cell(p("Small", l))).join("")}</table:table-row>`,
    `<table:table-row>${values.map((v) => cell(p("Cell", v))).join("")}${cell(`<text:p text:style-name="Cell"><text:page-number text:select-page="current">1</text:page-number> / <text:page-count>1</text:page-count></text:p>`)}</table:table-row>`,
    `</table:table>`,
    p("P", ""),
  ].join("");
}

let tableN = 0;
function block(b: Block): string {
  switch (b.t) {
    case "p":
      return p(b.bold ? (b.align === "right" ? "PBR" : "PB") : b.align === "right" ? "PR" : b.align === "center" ? "PC" : b.indent ? "PI" : "P", b.text);
    case "h":
      return p("Hd", b.text);
    case "list":
      return b.items.map((i) => p("Li", `- ${i}`)).join("");
    case "gap":
      return Array.from({ length: b.lines }, () => p("P", "")).join("");
    case "kv": {
      tableN++;
      const rows = b.rows.map(([k, v]) => `<table:table-row>${cell(p("CellB", k))}${cell(p("Cell", v))}</table:table-row>`).join("");
      return [
        b.title ? p("PB", b.title) : "",
        `<table:table table:name="Tableau${tableN}" table:style-name="T">`,
        `<table:table-column table:style-name="ColK"/><table:table-column table:style-name="ColV"/>`,
        rows,
        `</table:table>`,
        p("P", ""),
      ].join("");
    }
    case "sign":
      tableN++;
      return [
        `<table:table table:name="Signatures${tableN}" table:style-name="T">`,
        `<table:table-column table:number-columns-repeated="2"/>`,
        `<table:table-row>${cell(p("PC", b.left), "CN")}${cell(p("PC", b.right), "CN")}</table:table-row>`,
        `<table:table-row>${cell(p("P", "\n\n\n"), "CN")}${cell(p("P", "\n\n\n"), "CN")}</table:table-row>`,
        `</table:table>`,
      ].join("");
  }
}

const PARA = (name: string, para: string, txt = "") =>
  `<style:style style:name="${name}" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties ${para}/><style:text-properties ${txt}/></style:style>`;

function content(d: PvDoc): string {
  tableN = 0;
  const styles = [
    `<style:style style:name="T" style:family="table"><style:table-properties style:width="18cm" table:align="margins"/></style:style>`,
    `<style:style style:name="ColK" style:family="table-column"><style:table-column-properties style:column-width="6.5cm"/></style:style>`,
    `<style:style style:name="ColV" style:family="table-column"><style:table-column-properties style:column-width="11.5cm"/></style:style>`,
    `<style:style style:name="CB" style:family="table-cell"><style:table-cell-properties fo:border="0.5pt solid #000000" fo:padding="0.08cm"/></style:style>`,
    `<style:style style:name="CN" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding="0.05cm"/></style:style>`,
    PARA("P", 'fo:margin-bottom="0.12cm"'),
    PARA("PI", 'fo:margin-bottom="0.12cm" fo:margin-left="1cm"'),
    PARA("PB", 'fo:margin-bottom="0.12cm"', 'fo:font-weight="bold"'),
    PARA("PBR", 'fo:margin-bottom="0.12cm" fo:text-align="end"', 'fo:font-weight="bold"'),
    PARA("PR", 'fo:margin-bottom="0.12cm" fo:text-align="end"'),
    PARA("PC", 'fo:margin-bottom="0.12cm" fo:text-align="center"'),
    PARA("Li", 'fo:margin-bottom="0.06cm" fo:margin-left="0.6cm"'),
    PARA("Hd", 'fo:margin-top="0.3cm" fo:margin-bottom="0.15cm"', 'fo:font-weight="bold" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"'),
    PARA("H", ""),
    PARA("HB", "", 'fo:font-weight="bold"'),
    PARA("HBR", 'fo:text-align="end"', 'fo:font-weight="bold"'),
    PARA("Small", 'fo:text-align="center"', 'fo:font-size="8pt"'),
    PARA("Cell", ""),
    PARA("CellB", "", 'fo:font-weight="bold"'),
  ].join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content ${NS} office:version="1.3"><office:automatic-styles>${styles}</office:automatic-styles><office:body><office:text>${header(d)}${d.blocks.map(block).join("")}</office:text></office:body></office:document-content>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS} office:version="1.3"><office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss"/></office:font-face-decls><office:styles><style:default-style style:family="paragraph"><style:text-properties style:font-name="Arial" fo:font-size="11pt" fo:language="fr" fo:country="FR"/></style:default-style><style:style style:name="Standard" style:family="paragraph" style:class="text"/><style:style style:name="Footer" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:text-align="center"/><style:text-properties fo:font-size="8pt"/></style:style></office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.5cm" fo:margin-bottom="1.2cm" fo:margin-left="1.5cm" fo:margin-right="1.5cm"/><style:footer-style><style:header-footer-properties fo:min-height="0.6cm" fo:margin-top="0.3cm"/></style:footer-style></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"><style:footer><text:p text:style-name="Footer">Feuillet <text:page-number text:select-page="current">1</text:page-number> / <text:page-count>1</text:page-count></text:p></style:footer></style:master-page></office:master-styles></office:document-styles>`;

const MANIFEST = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="${ODT_MIME}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/></manifest:manifest>`;

const META = (title: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta ${NS} office:version="1.3"><office:meta><meta:generator>Kryptoflux</meta:generator><dc:title xmlns:dc="http://purl.org/dc/elements/1.1/">${esc(title)}</dc:title></office:meta></office:document-meta>`;

export function buildOdt(d: PvDoc): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  return zipStore([
    { name: "mimetype", data: enc.encode(ODT_MIME) },
    { name: "META-INF/manifest.xml", data: enc.encode(MANIFEST) },
    { name: "content.xml", data: enc.encode(content(d)) },
    { name: "styles.xml", data: enc.encode(STYLES) },
    { name: "meta.xml", data: enc.encode(META(d.header.title)) },
  ]);
}
