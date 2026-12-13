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

/**
 * Cartouche identique aux trames fournies (tableau « tabEnTete » à 15 colonnes : colonnes étroites
 * d'espacement, bloc « GENDARMERIE NATIONALE » grisé, intitulés en italique 8 pt, filets 0,05 pt).
 */
function header(d: PvDoc): string {
  const h = d.header;
  const c = (style: string, content = "", attrs = "") =>
    `<table:table-cell table:style-name="${style}" office:value-type="string"${attrs}>${content || '<text:p text:style-name="Standard"/>'}</table:table-cell>`;
  const cov = (n: number, style?: string) =>
    (style ? `<table:covered-table-cell table:style-name="${style}"/>` : "<table:covered-table-cell/>") +
    "<table:covered-table-cell/>".repeat(n - 1);
  const span = (n: number, rows = 1) =>
    ` table:number-columns-spanned="${n}"${rows > 1 ? ` table:number-rows-spanned="${rows}"` : ""}`;
  const sp = c("E.A1");
  const left = (style: string, txt: string, ps = "E.P8") => c(style, p(ps, txt), span(7)) + cov(6);
  const label = (style: string, txt: string) => c(style, p("E.Lbl", txt));
  const cols = ["A", "B", "A", "D", "A", "F", "A", "H", "A", "J", "A", "D", "A", "N", "O"]
    .map((k) => `<table:table-column table:style-name="E.${k}"/>`)
    .join("");
  return [
    `<table:table table:name="tabEnTete" table:style-name="E">${cols}`,
    `<table:table-row>${sp}${c("E.B1", p("E.Val", "GENDARMERIE NATIONALE"), span(7))}${cov(6)}${sp}${c("E.J1", p("E.P11", ""), span(5))}${cov(4)}${c("E.O1")}</table:table-row>`,
    `<table:table-row>${sp}${left("E.B2", h.compagnie, "E.P2")}${sp}${c("E.J2", p("E.P12", h.cadre), span(5, 2))}${cov(4)}${c("E.O2")}</table:table-row>`,
    `<table:table-row>${sp}${left("E.B2", "")}${sp}${cov(5, "E.J2")}${c("E.O2")}</table:table-row>`,
    `<table:table-row>${sp}${left("E.B2", "")}${sp}${c("E.J2", p("E.P12", h.title), span(5, 2))}${cov(4)}${c("E.O2")}</table:table-row>`,
    `<table:table-row>${sp}${left("E.B5", "")}${sp}${cov(5, "E.J2")}${c("E.O2")}</table:table-row>`,
    `<table:table-row>${sp}${label("E.L", "Code unité")}${sp}${label("E.L", "Nmr P.V.")}${c("E.T")}${label("E.L", "Année")}${c("E.T")}${label("E.L", "Nmr dossier justice")}${sp}${c("E.J6", p("E.P12", ""), span(1, 2))}${c("E.N0")}${label("E.LT", "Nmr pièce")}${c("E.N0")}${label("E.LT", "N° feuillet")}${c("E.R")}</table:table-row>`,
    `<table:table-row>${sp}${c("E.V", p("E.Val", h.codeUnite))}${sp}${c("E.V", p("E.Val", h.numPv))}${sp}${c("E.V", p("E.Val", h.annee))}${sp}${c("E.V", p("E.Val", h.dossierJustice))}${sp}<table:covered-table-cell table:style-name="E.J6"/>${sp}${c("E.V", p("E.Val", h.piece))}${sp}${c("E.V", `<text:p text:style-name="E.Val"><text:page-number text:select-page="current">1</text:page-number> / <text:page-count>1</text:page-count></text:p>`)}${c("E.R")}</table:table-row>`,
    `</table:table>`,
  ].join("");
}

/** Styles du cartouche (repris des trames : largeurs de colonnes, filets, polices). */
const HEADER_STYLES = (() => {
  const col = (n: string, w: string) =>
    `<style:style style:name="E.${n}" style:family="table-column"><style:table-column-properties style:column-width="${w}"/></style:style>`;
  const L = 'fo:border-left="0.05pt solid #000000"';
  const T = 'fo:border-top="0.05pt solid #000000"';
  const B = 'fo:border-bottom="0.05pt solid #000000"';
  const cellS = (n: string, borders: string, extra = "", va = "middle") =>
    `<style:style style:name="E.${n}" style:family="table-cell"><style:table-cell-properties style:vertical-align="${va}" fo:padding="0cm" ${borders || 'fo:border="none"'} ${extra}/></style:style>`;
  const para = (n: string, align: string, txt: string, ml = "0cm") =>
    `<style:style style:name="E.${n}" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-left="${ml}" fo:margin-top="0cm" fo:margin-bottom="0cm" fo:text-align="${align}"/><style:text-properties style:font-name="Arial" ${txt.includes("font-size") ? "" : 'fo:font-size="10pt" '}${txt}/></style:style>`;
  return [
    `<style:style style:name="E" style:family="table" style:master-page-name="Premiere"><style:table-properties style:width="18.6cm" fo:margin-top="0cm" fo:margin-bottom="0.101cm" table:align="margins"/></style:style>`,
    col("A", "0.035cm"),
    col("B", "1.612cm"),
    col("D", "1.969cm"),
    col("F", "1.164cm"),
    col("H", "2.505cm"),
    col("J", "6.622cm"),
    col("N", "2.471cm"),
    col("O", "0.039cm"),
    cellS("A1", ""),
    cellS("B1", `${L} ${T}`, 'fo:background-color="#e6e6e6"'),
    cellS("B2", L),
    cellS("B5", `${L} ${B}`),
    cellS("J1", L),
    cellS("J2", L, "", "top"),
    cellS("J6", `${L} ${B}`, "", "top"),
    cellS("O1", ""),
    cellS("O2", ""),
    cellS("L", L),
    cellS("LT", `${L} ${T}`),
    cellS("T", T),
    cellS("N0", ""),
    cellS("V", `${L} ${B}`),
    cellS("R", L),
    para("Val", "center", 'fo:font-weight="bold"'),
    para("P11", "start", 'fo:font-weight="bold"', "0.049cm"),
    para("P12", "start", 'fo:font-weight="bold"', "0.199cm"),
    para("P2", "start", 'fo:font-weight="normal"', "0.049cm"),
    para("P8", "start", 'fo:font-weight="normal"', "0.049cm"),
    para("Lbl", "center", 'fo:font-size="8pt" fo:font-style="italic"'),
  ].join("");
})();

let tableN = 0;
function block(b: Block): string {
  switch (b.t) {
    case "p":
      return p(
        b.bold
          ? b.align === "right"
            ? "PBR"
            : "PB"
          : b.align === "right"
            ? "PR"
            : b.align === "center"
              ? "PC"
              : b.indent
                ? "PI"
                : "P",
        b.text,
      );
    case "h":
      return p("Hd", b.text);
    case "list":
      return b.items.map((i) => p("Li", `- ${i}`)).join("");
    case "gap":
      return Array.from({ length: b.lines }, () => p("P", "")).join("");
    case "kv": {
      tableN++;
      const rows = b.rows
        .map(([k, v]) => `<table:table-row>${cell(p("CellB", k))}${cell(p("Cell", v))}</table:table-row>`)
        .join("");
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
    `<style:style style:name="T" style:family="table"><style:table-properties style:width="18.6cm" table:align="margins"/></style:style>`,
    `<style:style style:name="ColK" style:family="table-column"><style:table-column-properties style:column-width="6.7cm"/></style:style>`,
    `<style:style style:name="ColV" style:family="table-column"><style:table-column-properties style:column-width="11.9cm"/></style:style>`,
    `<style:style style:name="CB" style:family="table-cell"><style:table-cell-properties fo:border="0.5pt solid #000000" fo:padding="0.08cm"/></style:style>`,
    `<style:style style:name="CN" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding="0.05cm"/></style:style>`,
    PARA("P", 'fo:margin-bottom="0.12cm"'),
    PARA("PI", 'fo:margin-bottom="0.12cm" fo:margin-left="1cm"'),
    PARA("PB", 'fo:margin-bottom="0.12cm"', 'fo:font-weight="bold"'),
    PARA("PBR", 'fo:margin-bottom="0.12cm" fo:text-align="end"', 'fo:font-weight="bold"'),
    PARA("PR", 'fo:margin-bottom="0.12cm" fo:text-align="end"'),
    PARA("PC", 'fo:margin-bottom="0.12cm" fo:text-align="center"'),
    PARA("Li", 'fo:margin-bottom="0.06cm" fo:margin-left="0.6cm"'),
    PARA(
      "Hd",
      'fo:margin-top="0.3cm" fo:margin-bottom="0.15cm"',
      'fo:font-weight="bold" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"',
    ),
    PARA("H", ""),
    PARA("HB", "", 'fo:font-weight="bold"'),
    PARA("HBR", 'fo:text-align="end"', 'fo:font-weight="bold"'),
    PARA("Small", 'fo:text-align="center"', 'fo:font-size="8pt"'),
    PARA("Cell", ""),
    PARA("CellB", "", 'fo:font-weight="bold"'),
    HEADER_STYLES,
  ].join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content ${NS} office:version="1.3"><office:automatic-styles>${styles}</office:automatic-styles><office:body><office:text>${header(d)}${d.blocks.map(block).join("")}</office:text></office:body></office:document-content>`;
}

const PAGE = (name: string, header: boolean) =>
  `<style:page-layout style:name="${name}"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1cm" fo:margin-bottom="1.8cm" fo:margin-left="1.2cm" fo:margin-right="1.2cm"/>${header ? `<style:header-style><style:header-footer-properties fo:min-height="0cm" fo:margin-bottom="0.3cm"/></style:header-style>` : "<style:header-style/>"}<style:footer-style/></style:page-layout>`;

/** Bandeau des pages suivantes, comme les trames : « PV n° | Pièce n° | Feuillet n° x / N », filet dessous. */
const RUNNING = (h: PvDoc["header"]) => {
  const cell = (s: string) =>
    `<table:table-cell table:style-name="Pg.B1" office:value-type="string"><text:p text:style-name="Pg">${s}</text:p></table:table-cell>`;
  const edge = `<table:table-cell office:value-type="string"><text:p text:style-name="Pg"/></table:table-cell>`;
  return `<table:table table:name="Tab_Pagination" table:style-name="Pg"><table:table-column table:style-name="Pg.A"/><table:table-column table:style-name="Pg.B"/><table:table-column table:style-name="Pg.C"/><table:table-column table:style-name="Pg.D"/><table:table-column table:style-name="Pg.A"/><table:table-row>${edge}${cell(`PV n° ${esc(h.numPv)}`)}${cell(`Pièce n° ${esc(h.piece)}`)}${cell(`Feuillet n° <text:page-number text:select-page="current">2</text:page-number> / <text:page-count>2</text:page-count>`)}${edge}</table:table-row></table:table>`;
};

const STYLES = (h: PvDoc["header"]) => `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS} office:version="1.3"><office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss"/></office:font-face-decls><office:styles><style:default-style style:family="paragraph"><style:text-properties style:font-name="Arial" fo:font-size="11pt" fo:language="fr" fo:country="FR"/></style:default-style><style:style style:name="Standard" style:family="paragraph" style:class="text"/><style:style style:name="Pg" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:text-align="center"/><style:text-properties fo:font-size="10pt"/></style:style></office:styles><office:automatic-styles>${PAGE("pm1", true)}${PAGE("pm0", false)}<style:style style:name="Pg" style:family="table"><style:table-properties style:width="18.6cm" table:align="margins"/></style:style><style:style style:name="Pg.A" style:family="table-column"><style:table-column-properties style:column-width="0.041cm"/></style:style><style:style style:name="Pg.B" style:family="table-column"><style:table-column-properties style:column-width="4.581cm"/></style:style><style:style style:name="Pg.C" style:family="table-column"><style:table-column-properties style:column-width="8.761cm"/></style:style><style:style style:name="Pg.D" style:family="table-column"><style:table-column-properties style:column-width="5.177cm"/></style:style><style:style style:name="Pg.B1" style:family="table-cell"><style:table-cell-properties style:vertical-align="middle" fo:padding="0cm" fo:border-left="none" fo:border-right="none" fo:border-top="none" fo:border-bottom="0.05pt solid #000000"/></style:style></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"><style:header>${RUNNING(h)}</style:header></style:master-page><style:master-page style:name="Premiere" style:page-layout-name="pm0" style:next-style-name="Standard"/></office:master-styles></office:document-styles>`;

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
    { name: "styles.xml", data: enc.encode(STYLES(d.header)) },
    { name: "meta.xml", data: enc.encode(META(d.header.title)) },
  ]);
}
