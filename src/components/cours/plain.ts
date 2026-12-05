import { parseInline } from "@/lib/help/course";
import { termLabel } from "@/lib/help/glossary";

/** Texte du cours sans balisage (titres du sommaire, cartes, boutons qui ne peuvent pas contenir de lien). */
export const plainText = (s: string) =>
  parseInline(s)
    .map((x) => (x.t === "term" ? x.v || termLabel(x.id) : x.v))
    .join("");
