import { formatFr } from "@/lib/amounts";
import { eurText, formatEurCents, PRICE_SOURCE, type PriceTable } from "@/lib/prices/pairs";
import { computePrejudice } from "@/lib/prejudice";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { layout, nodeId } from "@/lib/graph/flows";
import type { KnownLabel } from "@/lib/labels/lookup";
import { type Flow, NOTICE, type Project, type SeenTransfer } from "@/lib/local/model";
import { A4, PdfDoc, type Rgb, textWidth, wrapText } from "@/lib/pdf/writer";
import { CATEGORY_LABELS, CERTAINTY_HELP, CERTAINTY_LABELS, type CertaintyKey, pl, utc } from "@/lib/ui/format";

/**
 * Rapport PDF d'un dossier : schéma des flux, flux qualifiés, adresses et étiquettes avec leur source,
 * transactions parcourues, journal des consultations. Mention obligatoire en pied de chaque page.
 * Fonction pure : mêmes données et même date → mêmes octets.
 */

export interface ReportInput {
  project: Project;
  /** Étiquettes publiques, clé « blockchain:adresse ». */
  publicLabels: Record<
    string,
    Pick<
      KnownLabel,
      "label" | "category" | "source" | "sourceRef" | "licence" | "certainty" | "provenanceVerified" | "publishedAt"
    >[]
  >;
  generatedAt: Date;
  /** Cours en euros (clé « paire|jour »), pour la valeur estimée des montants. */
  prices?: PriceTable;
}

const M = 40; // marge
const W = A4.w - 2 * M;
const TOP = 40;
const BOTTOM = A4.h - 58; // au-dessus du pied de page
const GREY: Rgb = [0.4, 0.4, 0.4];
const LIGHT: Rgb = [0.94, 0.95, 0.97];
const BORDER: Rgb = [0.78, 0.8, 0.84];
const RED: Rgb = [0.75, 0.1, 0.1];
const COLOR: Record<CertaintyKey, Rgb> = {
  etabli: [0.15, 0.3, 0.8],
  probable: [0.65, 0.4, 0.05],
  hypothese: [0.5, 0.2, 0.8],
};
const DASH: Record<CertaintyKey, number[]> = { etabli: [], probable: [6, 3], hypothese: [1.2, 2.4] };
const RANK: Record<CertaintyKey, number> = { etabli: 0, probable: 1, hypothese: 2 };

const amountOf = (raw: string | null, decimals: number | null, asset: string | null) =>
  raw !== null && decimals !== null ? `${formatFr(raw, decimals)} ${asset ?? ""}`.trim() : "-";
const DIRECTION: Record<SeenTransfer["direction"], string> = { in: "Entrant", out: "Sortant", self: "Vers soi-même" };
const STATUS: Record<SeenTransfer["status"], string> = {
  confirmed: "",
  pending: " (non confirmée)",
  failed: " (échouée)",
};

interface Column<T> {
  title: string;
  width: number; // fraction de la largeur utile
  get: (row: T) => string;
  link?: (row: T) => string | null;
  mono?: boolean;
}

class Writer {
  doc: PdfDoc;
  y = TOP;
  constructor(
    title: string,
    at: Date,
    private readonly header: string,
  ) {
    this.doc = new PdfDoc({ title, createdAt: at });
    this.newPage();
  }

  newPage() {
    this.doc.addPage();
    this.doc.text(M, 18, this.header, { size: 7, color: GREY });
    this.y = TOP;
  }

  ensure(h: number) {
    if (this.y + h > BOTTOM) this.newPage();
  }

  heading(s: string) {
    this.ensure(40);
    this.y += 6;
    this.doc.text(M, this.y, s, { size: 13, bold: true });
    this.y += 18;
    this.doc.line(M, this.y - 3, M + W, this.y - 3, { color: BORDER });
    this.y += 4;
  }

  para(s: string, o: { size?: number; bold?: boolean; color?: Rgb; indent?: number } = {}) {
    const size = o.size ?? 9;
    const lh = size * 1.3;
    for (const l of wrapText(s, W - (o.indent ?? 0), size, o.bold)) {
      this.ensure(lh);
      this.doc.text(M + (o.indent ?? 0), this.y, l, { size, bold: o.bold, color: o.color });
      this.y += lh;
    }
  }

  gap(h = 6) {
    this.y += h;
  }

  table<T>(cols: Column<T>[], rows: T[], empty: string) {
    if (rows.length === 0) {
      this.para(empty, { color: GREY });
      return;
    }
    const size = 6.8;
    const lh = size * 1.25;
    const pad = 2.5;
    const widths = cols.map((c) => c.width * W);
    const drawHeader = () => {
      const lines = cols.map((c, i) => wrapText(c.title, widths[i] - 2 * pad, size, true));
      const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
      this.ensure(h + lh * 2);
      this.doc.rect(M, this.y, W, h, { fill: LIGHT, stroke: BORDER });
      let x = M;
      lines.forEach((ls, i) => {
        ls.forEach((l, j) => this.doc.text(x + pad, this.y + pad + j * lh, l, { size, bold: true }));
        x += widths[i];
      });
      this.y += h;
    };
    drawHeader();
    for (const row of rows) {
      const lines = cols.map((c, i) => wrapText(c.get(row), widths[i] - 2 * pad, size));
      const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
      if (this.y + h > BOTTOM) {
        this.newPage();
        drawHeader();
      }
      this.doc.rect(M, this.y, W, h, { stroke: BORDER, width: 0.3 });
      let x = M;
      lines.forEach((ls, i) => {
        const url = cols[i].link?.(row);
        ls.forEach((l, j) =>
          this.doc.text(x + pad, this.y + pad + j * lh, l, { size, color: url ? COLOR.etabli : undefined }),
        );
        if (url) this.doc.link(x, this.y, widths[i], h, url);
        x += widths[i];
      });
      this.y += h;
    }
  }
}

/** Schéma des flux : cases (adresses) et flèches (flux regroupés par paire), mis à l'échelle de la page. */
const HL_RGB: Record<string, Rgb> = {
  rouge: [0.8, 0.12, 0.12],
  orange: [0.85, 0.5, 0.05],
  vert: [0.1, 0.55, 0.3],
  bleu: [0.15, 0.3, 0.8],
  violet: [0.5, 0.2, 0.8],
};

function drawGraph(
  w: Writer,
  flows: Flow[],
  positions: Project["positions"],
  pairRef: Map<string, string>,
  labelOf: (chain: Flow["chain"], a: string) => { text: string; sanction: boolean } | null,
  styleOf: (chain: Flow["chain"], a: string) => { highlight: string | null; note: string } = () => ({
    highlight: null,
    note: "",
  }),
) {
  const nodes = layout(flows, positions, 300, 90);
  const NW = 190;
  const NH = 50;
  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const bw = Math.max(...nodes.map((n) => n.x)) - minX + NW;
  const bh = Math.max(...nodes.map((n) => n.y)) - minY + NH;
  const availH = BOTTOM - w.y - 10;
  const s = Math.min(1, W / bw, availH / bh);
  const pos = new Map(nodes.map((n) => [n.id, { x: M + (n.x - minX) * s, y: w.y + (n.y - minY) * s, n }]));
  const nw = NW * s;
  const nh = NH * s;
  const doc = w.doc;

  const pairs = new Map<string, Flow[]>();
  for (const f of flows) {
    const k = `${nodeId(f.chain, f.from)}>${nodeId(f.chain, f.to)}`;
    pairs.set(k, [...(pairs.get(k) ?? []), f]);
  }
  for (const [k, list] of pairs) {
    const [a, b] = k.split(">");
    const pa = pos.get(a)!;
    const pb = pos.get(b)!;
    const c = list.reduce<CertaintyKey>((acc, f) => (RANK[f.certainty] > RANK[acc] ? f.certainty : acc), "etabli");
    const forward = pb.x >= pa.x + nw / 2;
    const x1 = forward ? pa.x + nw : pa.x;
    const x2 = forward ? pb.x : pb.x + nw;
    const y1 = pa.y + nh / 2;
    const y2 = pb.y + nh / 2;
    doc.line(x1, y1, x2, y2, { color: COLOR[c], width: list.some((f) => f.highlight) ? 2.6 : 1.1, dash: DASH[c] });
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const L = 7;
    doc.polygon(
      [
        [x2, y2],
        [x2 - L * Math.cos(ang - 0.4), y2 - L * Math.sin(ang - 0.4)],
        [x2 - L * Math.cos(ang + 0.4), y2 - L * Math.sin(ang + 0.4)],
      ],
      COLOR[c],
    );
    const ref = pairRef.get(k) ?? "";
    const tw = textWidth(ref, 7, true) + 4;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    doc.rect(mx - tw / 2, my - 5, tw, 10, { fill: [1, 1, 1], stroke: COLOR[c], width: 0.4 });
    doc.text(mx - tw / 2 + 2, my - 3.6, ref, { size: 7, bold: true, color: COLOR[c] });
  }
  const fs = Math.max(4.5, 7.5 * s);
  for (const { x, y, n } of pos.values()) {
    const l = labelOf(n.chain, n.address);
    const st = styleOf(n.chain, n.address);
    const hl = st.highlight ? HL_RGB[st.highlight] : null;
    doc.rect(x, y, nw, nh, {
      fill: [1, 1, 1],
      stroke: l?.sanction ? RED : (hl ?? BORDER),
      width: l?.sanction || hl ? 1.6 : 0.7,
    });
    const a = n.address;
    doc.text(x + 3, y + 3, CHAIN_LABELS[n.chain], { size: fs * 0.85, color: GREY });
    doc.text(x + 3, y + 3 + fs * 1.2, a.length > 22 ? `${a.slice(0, 10)}...${a.slice(-8)}` : a, {
      size: fs,
      bold: true,
    });
    if (l) {
      const [first] = wrapText(l.text, nw - 6, fs * 0.9);
      doc.text(x + 3, y + 3 + fs * 2.5, first ?? "", { size: fs * 0.9, color: l.sanction ? RED : [0.1, 0.1, 0.1] });
    }
    if (st.note) {
      const [n1] = wrapText(`Note : ${st.note}`, nw - 6, fs * 0.8);
      doc.text(x + 3, y + 3 + fs * (l ? 3.7 : 2.5), n1 ?? "", { size: fs * 0.8, color: GREY });
    }
  }
  w.y += bh * s + 12;
}

export function buildReport({ project: p, publicLabels, generatedAt, prices }: ReportInput): Uint8Array {
  const withEur = (amountTxt: string, it: Parameters<typeof eurText>[1]) => {
    const e = eurText(prices, it);
    return e ? `${amountTxt}\n≈ ${e}` : amountTxt;
  };
  const dossier =
    p.kind === "dossier" ? `Dossier ${p.procedureNumber} — ${p.title}` : "Consultation libre (sans dossier)";
  const w = new Writer(
    `Rapport — ${dossier}`,
    generatedAt,
    `Kryptoflux — ${dossier} — rapport généré le ${utc(generatedAt.toISOString())}`,
  );
  const doc = w.doc;

  const mine = (chain: Flow["chain"], a: string) =>
    p.addresses.find((x) => x.chain === chain && x.address === a)?.labels ?? [];
  const pub = (chain: Flow["chain"], a: string) => publicLabels[`${chain}:${a}`] ?? [];
  const labelOf = (chain: Flow["chain"], a: string) => {
    const pl = pub(chain, a);
    const ml = mine(chain, a);
    const sanction = pl.some((l) => l.category === "sanction") || ml.some((l) => l.category === "sanction");
    const first = ml[0]?.label ?? pl[0]?.label;
    return first ? { text: sanction ? `SANCTION — ${first}` : first, sanction } : null;
  };

  /* ---- Page de garde ---- */
  doc.text(M, w.y, "Rapport d'analyse de flux de crypto-actifs", { size: 17, bold: true });
  w.y += 26;
  w.para(dossier, { size: 11, bold: true });
  w.para(
    `Généré le ${utc(generatedAt.toISOString())}. Dossier créé le ${utc(p.createdAt)}, dernière modification le ${utc(p.updatedAt)}.`,
  );
  w.gap();
  const consultations = p.journal.filter((e) => e.type === "signed" && e.record.action === "consultation").length;
  w.para(
    `Contenu : ${p.addresses.length} ${pl(p.addresses.length, "adresse consultée", "adresses consultées")}, ${consultations} ${pl(consultations, "consultation signée", "consultations signées")}, ${p.flows.length} flux dans le graphe, ${p.seen.length} ${pl(p.seen.length, "transaction parcourue", "transactions parcourues")}.`,
  );
  w.gap(10);
  w.para("Comment lire ce rapport", { size: 10, bold: true });
  w.para(
    "- Toutes les dates et heures sont en temps universel (UTC). Heure légale française = UTC + 1 h en hiver, + 2 h en été.",
  );
  w.para("- Les montants sont exacts, sans arrondi, dans l'unité de l'actif (BTC, ETH, TRX, USDT…).");
  if (prices)
    w.para(
      `- « ≈ … € » : valeur estimée = montant × cours moyen en euros du jour (UTC) de la transaction, source ${PRICE_SOURCE} ; cours de la semaine pour les dates de plus de deux ans. Indicatif : le préjudice se fonde sur les sommes réellement versées par la victime.`,
    );
  w.para(
    "- Les adresses et identifiants de transaction (txid) sont reproduits en entier ; un txid en bleu est un lien vers un explorateur public.",
  );
  w.para("- Niveaux de certitude :");
  for (const c of ["etabli", "probable", "hypothese"] as const)
    w.para(`${CERTAINTY_LABELS[c]} : ${CERTAINTY_HELP[c]}`, { indent: 12 });
  w.para(
    "- Chaque consultation d'une source publique est horodatée et signée par le serveur de l'outil, avec l'empreinte SHA-256 de la réponse reçue (journal en fin de rapport). Les réponses brutes figurent dans l'export du dossier (fichier JSON).",
  );
  w.gap(8);
  w.para(NOTICE, { bold: true });

  /* ---- Schéma ---- */
  const pairRef = new Map<string, string>();
  const pairFlows: { ref: string; f: Flow }[] = [];
  const sortedFlows = [...p.flows].sort((a, b) => (a.time ?? "9999").localeCompare(b.time ?? "9999"));
  for (const f of sortedFlows) {
    const k = `${nodeId(f.chain, f.from)}>${nodeId(f.chain, f.to)}`;
    if (!pairRef.has(k)) pairRef.set(k, `L${pairRef.size + 1}`);
    pairFlows.push({ ref: pairRef.get(k)!, f });
  }
  w.newPage();
  w.heading("1. Schéma des flux");
  if (p.flows.length === 0) w.para("Aucun flux n'a été ajouté au graphe de ce dossier.", { color: GREY });
  else {
    w.para(
      "Chaque case est une adresse, chaque flèche un ou plusieurs flux (repère L1, L2… détaillé au tableau suivant). Trait plein : établi ; tirets : probable ; pointillés : hypothèse (la certitude la plus faible des flux regroupés). Cadre rouge : adresse sanctionnée.",
      { size: 8, color: GREY },
    );
    w.gap(4);
    drawGraph(w, p.flows, p.positions, pairRef, labelOf, styleFinder(p));
  }

  /* ---- Flux ---- */
  w.heading("2. Flux du graphe et niveaux de certitude");
  w.table<{ ref: string; f: Flow }>(
    [
      { title: "Repère", width: 0.06, get: (r) => r.ref },
      { title: "Date (UTC)", width: 0.1, get: (r) => (r.f.time ? utc(r.f.time).replace(" UTC", "") : "-") },
      { title: "De", width: 0.16, get: (r) => `${r.f.from} (${CHAIN_LABELS[r.f.chain]})` },
      { title: "Vers", width: 0.16, get: (r) => r.f.to },
      {
        title: "Montant",
        width: 0.12,
        get: (r) =>
          r.f.kind === "lien" ? "Lien posé par l'enquêteur" : withEur(amountOf(r.f.raw, r.f.decimals, r.f.asset), r.f),
      },
      { title: "Certitude", width: 0.08, get: (r) => CERTAINTY_LABELS[r.f.certainty] },
      { title: "Txid", width: 0.16, get: (r) => r.f.txid ?? "-", link: (r) => r.f.explorerUrl },
      { title: "Note / précision", width: 0.16, get: (r) => [r.f.note, r.f.detail].filter(Boolean).join(" — ") || "-" },
    ],
    pairFlows,
    "Aucun flux.",
  );

  /* ---- Adresses et étiquettes ---- */
  /* ---- Préjudice suivi ---- */
  const pj = computePrejudice(p, prices, publicLabels);
  if (pj.victims.length && prices) {
    const eur = (c: bigint) => (c === BigInt(0) ? "0 €" : formatEurCents(c));
    const share = (c: bigint) =>
      pj.total > BigInt(0) ? ` (${(Number((c * BigInt(1000)) / pj.total) / 10).toLocaleString("fr-FR")} %)` : "";
    w.heading("3. Préjudice suivi (indicatif)");
    w.para(
      `Fonds sortis des adresses étiquetées « victime » (${pj.victims.map((v) => v.address).join(", ")}) et retrouvés dans le graphe, valorisés au cours du jour de chaque transaction. Une adresse qui mélange ces fonds à d'autres les transmet en proportion ; le suivi s'arrête aux plateformes, mélangeurs et ponts.`,
      { size: 8, color: GREY },
    );
    w.gap(4);
    const rows: [string, string][] = [
      ["Total sorti des adresses de la victime", eur(pj.total)],
      ...pj.platforms.map((b): [string, string] => [
        `Arrivé sur une plateforme : ${b.name}`,
        eur(b.cents) + share(b.cents),
      ]),
      ...pj.ruptures.map((b): [string, string] => [`Point de rupture : ${b.name}`, eur(b.cents) + share(b.cents)]),
      ["Sans suite connue", eur(pj.unknownTotal) + share(pj.unknownTotal)],
      ...(pj.returned > BigInt(0)
        ? [["Revenu à la victime", eur(pj.returned) + share(pj.returned)] as [string, string]]
        : []),
    ];
    w.table<[string, string]>(
      [
        { title: "Destination", width: 0.7, get: (r) => r[0] },
        { title: "Montant estimé", width: 0.3, get: (r) => r[1] },
      ],
      rows,
      "",
    );
    if (pj.unknown.length) {
      w.gap(4);
      w.para(
        `Adresses sans suite connue : ${pj.unknown
          .slice(0, 20)
          .map((u) => `${u.address} (${eur(u.cents)})`)
          .join(" ; ")}${pj.unknown.length > 20 ? " ; …" : ""}`,
        { size: 8 },
      );
    }
    if (pj.unvaluedVictimFlows || pj.skippedFlows)
      w.para(
        `Non comptés : ${pj.unvaluedVictimFlows} ${pl(pj.unvaluedVictimFlows, "sortie", "sorties")} de la victime sans cours en euros, ${pj.skippedFlows} ${pl(pj.skippedFlows, "autre flux", "autres flux")} sans cours ou « hypothèse ».`,
        { size: 8, color: GREY },
      );
  }
  const n = pj.victims.length && prices ? 1 : 0;

  w.heading(`${3 + n}. Adresses et étiquettes`);
  const addrs = new Map<string, { chain: Flow["chain"]; address: string }>();
  for (const a of p.addresses) addrs.set(nodeId(a.chain, a.address), a);
  for (const f of p.flows)
    for (const a of [f.from, f.to])
      if (!addrs.has(nodeId(f.chain, a))) addrs.set(nodeId(f.chain, a), { chain: f.chain, address: a });
  if (addrs.size === 0) w.para("Aucune adresse.", { color: GREY });
  for (const { chain, address } of addrs.values()) {
    const pa = p.addresses.find((x) => x.chain === chain && x.address === address);
    const pl = pub(chain, address);
    const ml = mine(chain, address);
    w.ensure(40);
    w.para(`${CHAIN_LABELS[chain]} — ${address}`, {
      bold: true,
      size: 8.5,
      color: pl.some((l) => l.category === "sanction") ? RED : undefined,
    });
    w.para(
      pa
        ? `Consultée ${pa.consultations} fois, du ${utc(pa.firstConsultedAt)} au ${utc(pa.lastConsultedAt)}.${pa.note ? ` Note : ${pa.note}` : ""}`
        : "Présente dans le graphe, non consultée directement.",
      { size: 8, indent: 10 },
    );
    for (const l of ml)
      w.para(
        `Étiquette du dossier : ${l.label} — ${CATEGORY_LABELS[l.category] ?? l.category} — ${CERTAINTY_LABELS[l.certainty]} — posée le ${utc(l.at)}${l.basis ? ` — fondement : ${l.basis}` : ""}${l.fromSource ? ` — reprise de : ${l.fromSource}` : ""}`,
        { size: 8, indent: 10 },
      );
    for (const l of pl)
      w.para(
        `Source publique : ${l.label} — ${CATEGORY_LABELS[l.category] ?? l.category} — ${CERTAINTY_LABELS[l.certainty]} — source : ${l.source}${l.sourceRef ? ` (${l.sourceRef})` : ""}, licence ${l.licence}${l.publishedAt ? `, données du ${l.publishedAt}` : ""}${l.provenanceVerified ? "" : " — provenance non vérifiée"}`,
        { size: 8, indent: 10, color: l.category === "sanction" ? RED : undefined },
      );
    if (ml.length === 0 && pl.length === 0) w.para("Aucune étiquette connue.", { size: 8, indent: 10, color: GREY });
    w.gap(4);
  }

  /* ---- Transactions parcourues ---- */
  w.heading(`${4 + n}. Transactions parcourues`);
  w.para("Transactions affichées à l'écran pendant l'enquête, dans l'ordre de l'adresse consultée puis de la date.", {
    size: 8,
    color: GREY,
  });
  w.gap(3);
  const seen = [...p.seen].sort(
    (a, b) => a.viewed.localeCompare(b.viewed) || (a.time ?? "9999").localeCompare(b.time ?? "9999"),
  );
  w.table<SeenTransfer>(
    [
      { title: "Date (UTC)", width: 0.1, get: (t) => (t.time ? utc(t.time).replace(" UTC", "") : "non confirmée") },
      { title: "Adresse consultée", width: 0.17, get: (t) => `${t.viewed} (${CHAIN_LABELS[t.chain]})` },
      { title: "Sens", width: 0.08, get: (t) => DIRECTION[t.direction] + STATUS[t.status] },
      { title: "Montant", width: 0.13, get: (t) => withEur(amountOf(t.raw, t.decimals, t.asset), t) },
      {
        title: "Contreparties",
        width: 0.22,
        get: (t) =>
          (t.counterparties.join(", ") || "-") +
          (t.counterpartyCount > t.counterparties.length
            ? ` (+ ${t.counterpartyCount - t.counterparties.length})`
            : "") +
          (t.note ? ` — ${t.note}` : ""),
      },
      { title: "Txid", width: 0.22, get: (t) => t.txid, link: (t) => t.explorerUrl },
      { title: "Bloc", width: 0.08, get: (t) => (t.blockHeight === null ? "-" : String(t.blockHeight)) },
    ],
    seen,
    "Aucune transaction parcourue.",
  );

  /* ---- Journal ---- */
  w.heading(`${5 + n}. Journal des consultations et opérations`);
  w.para(
    "« Signée » : entrée horodatée et signée par le serveur (vérifiable). « Locale » : opération faite dans l'appareil.",
    { size: 8, color: GREY },
  );
  w.gap(3);
  w.table(
    [
      {
        title: "Date (UTC)",
        width: 0.12,
        get: (e) => utc(e.type === "signed" ? e.record.at : e.at).replace(" UTC", ""),
      },
      {
        title: "Type",
        width: 0.12,
        get: (e) =>
          e.type === "signed"
            ? e.record.action === "consultation"
              ? "Consultation (signée)"
              : "Export (signé)"
            : `Locale : ${e.action}`,
      },
      {
        title: "Source / détail",
        width: 0.3,
        get: (e) =>
          e.type === "signed"
            ? `${e.record.source}${e.record.httpStatus ? ` — HTTP ${e.record.httpStatus}` : ""}${e.record.fromCache ? " — cache du serveur" : ""}`
            : e.detail,
      },
      { title: "Adresse", width: 0.22, get: (e) => (e.type === "signed" ? e.record.address : e.address) ?? "-" },
      { title: "Empreinte SHA-256", width: 0.24, get: (e) => (e.type === "signed" ? (e.record.sha256 ?? "-") : "-") },
    ],
    p.journal,
    "Journal vide.",
  );

  w.gap(10);
  w.para(
    "Empreinte de ce fichier : l'empreinte SHA-256 du présent PDF est calculée après sa création ; elle est affichée à l'écran lors de l'export et inscrite, horodatée et signée, au journal du dossier (elle ne peut pas figurer dans le fichier lui-même).",
    { size: 8, color: GREY },
  );

  footers(doc);
  return doc.output();
}

/** Pied de page sur chaque page : mention obligatoire et numéro de page. */
function footers(doc: PdfDoc) {
  const n = doc.pageCount;
  const footer = wrapText(NOTICE, W - 60, 7);
  for (let i = 0; i < n; i++) {
    footer.forEach((l, j) => doc.text(M, A4.h - 44 + j * 9, l, { size: 7, color: GREY }, i));
    const pg = `Page ${i + 1} / ${n}`;
    doc.text(M + W - textWidth(pg, 7), A4.h - 44, pg, { size: 7, color: GREY }, i);
  }
}

type PublicLabels = ReportInput["publicLabels"];

function styleFinder(p: Project) {
  return (chain: Flow["chain"], a: string) => {
    const e = p.addresses.find((x) => x.chain === chain && x.address === a);
    return { highlight: e?.highlight ?? null, note: e?.note ?? "" };
  };
}

function labelFinder(p: Project, publicLabels: PublicLabels) {
  return (chain: Flow["chain"], a: string) => {
    const pl = publicLabels[`${chain}:${a}`] ?? [];
    const ml = p.addresses.find((x) => x.chain === chain && x.address === a)?.labels ?? [];
    const sanction = pl.some((l) => l.category === "sanction") || ml.some((l) => l.category === "sanction");
    const first = ml[0]?.label ?? pl[0]?.label;
    return first ? { text: sanction ? `SANCTION — ${first}` : first, sanction } : null;
  };
}

/**
 * PDF du graphe seul : le schéma sur une page, puis la liste des flèches (repères L1, L2…) avec montants,
 * dates, certitude et notes. Pour joindre le schéma à une procédure sans le rapport complet.
 */
export function buildGraphPdf({ project: p, publicLabels, generatedAt, prices }: ReportInput): Uint8Array {
  const dossier =
    p.kind === "dossier" ? `Dossier ${p.procedureNumber} — ${p.title}` : "Consultation libre (sans dossier)";
  const w = new Writer(
    `Graphe — ${dossier}`,
    generatedAt,
    `Kryptoflux — ${dossier} — graphe exporté le ${utc(generatedAt.toISOString())}`,
  );
  const labelOf = labelFinder(p, publicLabels);
  w.doc.text(M, w.y, "Schéma des flux de crypto-actifs", { size: 15, bold: true });
  w.y += 22;
  w.para(dossier, { size: 10, bold: true });
  w.para(
    "Chaque case est une adresse, chaque flèche un ou plusieurs flux (repère L1, L2… détaillé ci-dessous). Trait plein : établi ; tirets : probable ; pointillés : hypothèse. Cadre rouge : adresse sanctionnée. Dates en temps universel (UTC).",
    { size: 8, color: GREY },
  );
  w.gap(6);
  const pairRef = new Map<string, string>();
  const rows: { ref: string; f: Flow }[] = [];
  for (const f of [...p.flows].sort((a, b) => (a.time ?? "9999").localeCompare(b.time ?? "9999"))) {
    const k = `${nodeId(f.chain, f.from)}>${nodeId(f.chain, f.to)}`;
    if (!pairRef.has(k)) pairRef.set(k, `L${pairRef.size + 1}`);
    rows.push({ ref: pairRef.get(k)!, f });
  }
  if (p.flows.length === 0) w.para("Aucun flux dans le graphe.", { color: GREY });
  else drawGraph(w, p.flows, p.positions, pairRef, labelOf, styleFinder(p));
  w.heading("Détail des flèches");
  w.table<{ ref: string; f: Flow }>(
    [
      { title: "Repère", width: 0.07, get: (r) => r.ref },
      { title: "Date (UTC)", width: 0.12, get: (r) => (r.f.time ? utc(r.f.time).replace(" UTC", "") : "-") },
      { title: "De", width: 0.2, get: (r) => `${r.f.from} (${CHAIN_LABELS[r.f.chain]})` },
      { title: "Vers", width: 0.2, get: (r) => r.f.to },
      {
        title: "Montant",
        width: 0.15,
        get: (r) => {
          if (r.f.kind === "lien") return "Lien posé par l'enquêteur";
          const a = amountOf(r.f.raw, r.f.decimals, r.f.asset);
          const e = eurText(prices, r.f);
          return e ? `${a}\n≈ ${e}` : a;
        },
      },
      { title: "Certitude", width: 0.09, get: (r) => CERTAINTY_LABELS[r.f.certainty] },
      {
        title: "Note",
        width: 0.17,
        get: (r) => [r.f.note, r.f.detail].filter(Boolean).join(" — ") || "-",
        link: (r) => r.f.explorerUrl,
      },
    ],
    rows,
    "Aucun flux.",
  );
  footers(w.doc);
  return w.doc.output();
}
