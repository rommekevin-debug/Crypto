/**
 * Modèle neutre d'un procès-verbal : un en-tête (cartouche de la gendarmerie) et une suite de blocs.
 * Le même modèle est rendu à l'écran (aperçu), en OpenDocument (.odt, modifiable dans LibreOffice ou Word)
 * et en PDF. Rien n'est envoyé au serveur : la rédaction se fait entièrement dans l'appareil.
 */

export type Block =
  /** Paragraphe ; `\n` = retour à la ligne dans le même paragraphe. */
  | { t: "p"; text: string; bold?: boolean; align?: "center" | "right"; indent?: boolean }
  /** Titre de partie (gras, souligné). */
  | { t: "h"; text: string }
  /** Liste à tirets. */
  | { t: "list"; items: string[] }
  /** Tableau à deux colonnes encadré (libellé / valeur), avec titre facultatif. */
  | { t: "kv"; rows: (readonly [string, string])[]; title?: string }
  /** Lignes vides (place laissée pour la rédaction). */
  | { t: "gap"; lines: number }
  /** Signatures côte à côte, avec la place pour signer. */
  | { t: "sign"; left: string; right: string };

export interface PvHeader {
  compagnie: string;
  /** « COMMISSION ROGATOIRE ». */
  cadre: string;
  title: string;
  codeUnite: string;
  numPv: string;
  annee: string;
  dossierJustice: string;
  piece: string;
}

export interface PvDoc {
  header: PvHeader;
  blocks: Block[];
}

/** Pointillés à compléter à la main (version vierge ou information inconnue). */
export const dots = (n = 24) => ".".repeat(n);

/** Texte brut d'un PV (aperçu, copie, tests). */
export function pvText(d: PvDoc): string {
  const h = d.header;
  const out = [
    `GENDARMERIE NATIONALE — ${h.cadre}`,
    `${h.compagnie} — ${h.title}`,
    `Code unité ${h.codeUnite} · N° P.V. ${h.numPv} · Année ${h.annee} · N° dossier justice ${h.dossierJustice} · N° pièce ${h.piece}`,
    "",
  ];
  for (const b of d.blocks) {
    if (b.t === "p" || b.t === "h") out.push(b.text);
    else if (b.t === "list") out.push(...b.items.map((i) => `- ${i}`));
    else if (b.t === "kv") {
      if (b.title) out.push(b.title);
      out.push(...b.rows.map(([k, v]) => `${k} : ${v}`));
    } else if (b.t === "gap") out.push(...Array(Math.min(b.lines, 2)).fill(""));
    else out.push(`${b.left}    ${b.right}`);
  }
  return out.join("\n");
}
