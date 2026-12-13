import { formatFr } from "@/lib/amounts";
import { CHAIN_LABELS, type Chain } from "@/lib/chains/types";

/**
 * Projet de réquisition rédigé à partir du dossier. Texte neutre à adapter aux modèles de l'unité :
 * l'outil ne remplace ni le logiciel de rédaction des procédures ni la validation hiérarchique.
 */
export type Frame = "flagrance" | "preliminaire" | "instruction";
export const FRAMES: Record<Frame, { label: string; article: string; en: string }> = {
  flagrance: {
    label: "Enquête de flagrance",
    article: "article 60-1 du code de procédure pénale",
    en: "a flagrante delicto investigation (article 60-1 of the French Code of Criminal Procedure)",
  },
  preliminaire: {
    label: "Enquête préliminaire",
    article: "article 77-1-1 du code de procédure pénale (sur autorisation du procureur de la République)",
    en: "a preliminary investigation (article 77-1-1 of the French Code of Criminal Procedure, authorised by the Public Prosecutor)",
  },
  instruction: {
    label: "Commission rogatoire",
    article: "article 99-3 du code de procédure pénale",
    en: "a letter rogatory issued by an investigating judge (article 99-3 of the French Code of Criminal Procedure)",
  },
};

export interface RequestItem {
  chain: Chain;
  address: string;
  /** Transactions arrivées à cette adresse (txid, date UTC, montant). */
  movements: { txid: string; time: string | null; raw: string; decimals: number; asset: string }[];
}

export interface RequestInput {
  kind: "plateforme" | "gel";
  lang: "fr" | "en";
  recipient: string;
  unit: string;
  officer: string;
  procedure: string;
  frame: Frame;
  offence: string;
  items: RequestItem[];
  /** Pour un gel : jeton visé. */
  asset?: "USDT" | "USDC";
  date: string; // AAAA-MM-JJ
}

const amountTxt = (m: RequestItem["movements"][number]) => `${formatFr(m.raw, m.decimals)} ${m.asset}`;
const when = (t: string | null) => (t ? `${t.replace("T", " ").slice(0, 19)} UTC` : "date non confirmée");

function itemLines(items: RequestItem[], lang: "fr" | "en"): string[] {
  const out: string[] = [];
  items.forEach((it, i) => {
    out.push(`${i + 1}. ${CHAIN_LABELS[it.chain]} — ${it.address}`);
    for (const m of it.movements) {
      out.push(
        lang === "fr"
          ? `   - transaction ${m.txid}, ${when(m.time)}, ${amountTxt(m)}`
          : `   - transaction ${m.txid}, ${when(m.time)}, ${amountTxt(m)}`,
      );
    }
  });
  return out;
}

export function buildRequest(r: RequestInput): string {
  const f = FRAMES[r.frame];
  const blank = (s: string, ph: string) => s.trim() || ph;
  if (r.lang === "fr") {
    const head = [
      `PROJET — à reprendre dans le logiciel de rédaction des procédures et à adapter aux modèles de l'unité`,
      ``,
      `${blank(r.unit, "[Unité]")}`,
      `Procédure n° ${blank(r.procedure, "[n° de procédure]")}`,
      `Le ${r.date}`,
      ``,
      `Destinataire : ${blank(r.recipient, "[plateforme / émetteur]")}`,
      ``,
      `RÉQUISITION`,
      ``,
      `Nous, ${blank(r.officer, "[grade, nom, qualité d'officier de police judiciaire]")}, agissant en ${f.label.toLowerCase()} sur le fondement de l'${f.article}, dans le cadre d'une procédure ouverte du chef de ${blank(r.offence, "[qualification]")},`,
      ``,
    ];
    const body =
      r.kind === "plateforme"
        ? [
            `Requérons la société désignée ci-dessus de nous communiquer, pour le ou les comptes clients associés aux adresses et transactions suivantes :`,
            ``,
            ...itemLines(r.items, "fr"),
            ``,
            `- l'identité complète du ou des titulaires et les pièces fournies lors de l'ouverture du compte (vérification d'identité) ;`,
            `- les coordonnées déclarées (adresse postale, téléphone, courriel) ;`,
            `- les adresses IP et horodatages de connexion, appareils utilisés ;`,
            `- les comptes bancaires et moyens de paiement rattachés ;`,
            `- l'historique des dépôts et retraits (crypto-actifs et monnaie), avec les adresses de retrait ;`,
            `- le solde actuel du ou des comptes.`,
            ``,
            `Demandons, dans la mesure permise par le droit applicable, le gel conservatoire des avoirs du ou des comptes concernés, et de ne pas informer le client de la présente demande.`,
          ]
        : [
            `Requérons la société désignée ci-dessus, émettrice du jeton ${r.asset ?? "[USDT / USDC]"}, de procéder au gel (inscription sur liste noire) des adresses suivantes, qui détiennent des fonds provenant de l'infraction :`,
            ``,
            ...itemLines(r.items, "fr"),
            ``,
            `et de nous confirmer l'exécution du gel, le montant immobilisé et les conditions de restitution des fonds aux victimes.`,
          ];
    return [
      ...head,
      ...body,
      ``,
      `Réponse à adresser à : ${blank(r.unit, "[unité, adresse, courriel]")}.`,
      ``,
      `L'officier de police judiciaire`,
    ].join("\n");
  }
  const head = [
    `DRAFT — to be adapted to the unit's templates`,
    ``,
    `${blank(r.unit, "[Unit]")}`,
    `Case number: ${blank(r.procedure, "[case number]")}`,
    `Date: ${r.date}`,
    ``,
    `To: ${blank(r.recipient, "[platform / issuer]")}`,
    ``,
    `LAW ENFORCEMENT REQUEST`,
    ``,
    `I, ${blank(r.officer, "[rank, name], judicial police officer (France)")}, acting within ${f.en}, in an investigation into ${blank(r.offence, "[offence]")},`,
    ``,
  ];
  const body =
    r.kind === "plateforme"
      ? [
          `request that you provide, for the customer account(s) linked to the following addresses and transactions:`,
          ``,
          ...itemLines(r.items, "en"),
          ``,
          `- full identity of the account holder(s) and KYC documents;`,
          `- registered contact details (postal address, phone, e-mail);`,
          `- login IP addresses with timestamps, devices used;`,
          `- linked bank accounts and payment methods;`,
          `- deposit and withdrawal history (crypto and fiat), including withdrawal addresses;`,
          `- current account balance.`,
          ``,
          `Where permitted by applicable law, please freeze the assets held in the relevant account(s) and do not notify the customer of this request.`,
        ]
      : [
          `request that you, as issuer of ${r.asset ?? "[USDT / USDC]"}, freeze (blacklist) the following addresses, which hold proceeds of the offence:`,
          ``,
          ...itemLines(r.items, "en"),
          ``,
          `and confirm the freeze, the amount immobilised and the conditions for returning the funds to the victims.`,
        ];
  return [
    ...head,
    ...body,
    ``,
    `Please reply to: ${blank(r.unit, "[unit, address, e-mail]")}.`,
    ``,
    `Judicial police officer`,
  ].join("\n");
}

/** Adresse proposée dans le générateur, avec les flux du graphe qui y arrivent. */
export interface Candidate {
  ref: string;
  item: RequestItem;
  label: string | null;
  suggested: boolean;
}

interface ProjectLike {
  addresses: { chain: Chain; address: string; labels: { label: string; category: string }[] }[];
  flows: {
    chain: Chain;
    to: string;
    txid: string | null;
    time: string | null;
    raw: string | null;
    decimals: number | null;
    asset: string | null;
  }[];
}

const refOf = (chain: Chain, address: string) => `${chain}:${address}`;

/**
 * Liste des adresses du dossier utiles à une réquisition : celles étiquetées « plateforme » d'abord (cochées),
 * puis les destinations de flux, puis les autres. `forced` : adresse transmise par une fiche (ajoutée si absente du dossier).
 */
export function candidates(p: ProjectLike | null, forced: { chain: Chain; address: string } | null): Candidate[] {
  const map = new Map<string, Candidate>();
  const add = (chain: Chain, address: string) => {
    const ref = refOf(chain, address);
    let c = map.get(ref);
    if (!c) {
      c = { ref, item: { chain, address, movements: [] }, label: null, suggested: false };
      map.set(ref, c);
    }
    return c;
  };
  for (const a of p?.addresses ?? []) {
    const c = add(a.chain, a.address);
    const plat = a.labels.find((l) => l.category === "plateforme");
    if (plat) {
      c.label = plat.label;
      c.suggested = true;
    }
  }
  for (const f of p?.flows ?? []) {
    const c = add(f.chain, f.to);
    if (f.txid && f.raw && f.decimals !== null && f.asset && !c.item.movements.some((m) => m.txid === f.txid))
      c.item.movements.push({ txid: f.txid, time: f.time, raw: f.raw, decimals: f.decimals, asset: f.asset });
  }
  if (forced) add(forced.chain, forced.address).suggested = true;
  const rank = (c: Candidate) => (c.suggested ? 0 : c.item.movements.length > 0 ? 1 : 2);
  return [...map.values()].sort((a, b) => rank(a) - rank(b));
}
