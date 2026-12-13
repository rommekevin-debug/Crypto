import { formatUnits } from "@/lib/amounts";
import { CHAIN_LABELS } from "@/lib/chains/types";
import { NOTICE, type Project, type SeenTransfer } from "@/lib/local/model";
import { CERTAINTY_LABELS } from "@/lib/ui/format";
import { eurPlain, PRICE_SOURCE, type PriceTable } from "@/lib/prices/pairs";

/**
 * Export CSV des transactions parcourues d'un dossier, prévu pour un tableur réglé en français :
 * séparateur « ; », virgule décimale, encodage UTF-8 avec BOM, fins de ligne CRLF.
 * Les montants sont exacts (aucun arrondi) ; le montant brut en unités de base est aussi fourni.
 */

const DIRECTION: Record<SeenTransfer["direction"], string> = { in: "Entrant", out: "Sortant", self: "Vers soi-même" };
const STATUS: Record<SeenTransfer["status"], string> = {
  confirmed: "Confirmée",
  pending: "Non confirmée",
  failed: "Échouée",
};

/** Protège une cellule : guillemets, et neutralisation des formules (=, +, -, @) pour les tableurs. */
export function csvCell(v: string | number | null): string {
  let s = v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

const decimalFr = (raw: string, decimals: number) => formatUnits(raw, decimals).replace(".", ",");

export function buildTransfersCsv(p: Project, prices?: PriceTable): string {
  // Certitude des flux du graphe correspondant à chaque transaction (la plus faible s'il y en a plusieurs).
  const rank = { etabli: 0, probable: 1, hypothese: 2 } as const;
  const inGraph = new Map<string, keyof typeof rank>();
  for (const f of p.flows) {
    if (!f.txid) continue;
    const k = `${f.chain}|${f.txid}|${f.asset ?? ""}`;
    const cur = inGraph.get(k);
    if (!cur || rank[f.certainty] > rank[cur]) inGraph.set(k, f.certainty);
  }
  const labels = (chain: SeenTransfer["chain"], a: string) =>
    (p.addresses.find((x) => x.chain === chain && x.address === a)?.labels ?? [])
      .map((l) => `${l.label} (${CERTAINTY_LABELS[l.certainty]})`)
      .join(" | ");

  const header = [
    "Blockchain",
    "Adresse consultée",
    "Date (UTC)",
    "Sens",
    "Statut",
    "Actif",
    "Contrat du jeton",
    "Montant",
    "Montant brut (unités de base)",
    "Décimales",
    "Valeur estimée (EUR, cours du jour)",
    "Contreparties",
    "Nombre de contreparties",
    "Étiquettes du dossier (contreparties)",
    "Précision (tag de destination, commentaire, part blindée)",
    "Frais (BTC, LTC, DOGE, BCH, ZEC)",
    "Txid",
    "Bloc",
    "Lien explorateur",
    "Dans le graphe (certitude)",
    "Vue pour la première fois le (UTC)",
  ];
  const rows = [...p.seen]
    .sort((a, b) => a.viewed.localeCompare(b.viewed) || (a.time ?? "9999").localeCompare(b.time ?? "9999"))
    .map((t) => {
      const g = inGraph.get(`${t.chain}|${t.txid}|${t.asset}`);
      return [
        CHAIN_LABELS[t.chain],
        t.viewed,
        t.time ? t.time.replace("T", " ").slice(0, 19) : "",
        DIRECTION[t.direction],
        STATUS[t.status],
        t.asset,
        t.contract,
        decimalFr(t.raw, t.decimals),
        t.raw,
        t.decimals,
        eurPlain(prices, t),
        t.counterparties.join(" | "),
        t.counterpartyCount,
        t.counterparties
          .map((c) => labels(t.chain, c))
          .filter(Boolean)
          .join(" | "),
        t.note ?? "",
        t.fee === null ? "" : decimalFr(t.fee, 8),
        t.txid,
        t.blockHeight,
        t.explorerUrl,
        g ? CERTAINTY_LABELS[g] : "",
        t.firstSeenAt.replace("T", " ").slice(0, 19),
      ];
    });
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(";"));
  lines.push("", csvCell(NOTICE));
  if (prices)
    lines.push(
      csvCell(
        `Valeur estimée : montant × cours moyen en euros du jour UTC de la transaction (${PRICE_SOURCE}) ; cours hebdomadaire pour les dates de plus de deux ans. Indicatif.`,
      ),
    );
  return `﻿${lines.join("\r\n")}\r\n`;
}
