import { formatFr } from "@/lib/amounts";
import { CHAIN_LABELS, type Chain } from "@/lib/chains/types";
import { type Block, dots, type PvDoc } from "./doc";

/**
 * Trames de procès-verbaux « crypto-actifs » en commission rogatoire, reprises des modèles d'unité :
 * réquisition à une plateforme, investigations (exploitation d'un retour de réquisition),
 * motivation d'une ordonnance de saisie, transfert des actifs saisis vers l'Agrasc.
 *
 * Deux versions :
 * - « vierge » : la trame seule, sans aucune valeur ni exemple, à compléter à la main ;
 * - « pré-remplie » : complétée avec les informations saisies et les éléments du dossier ouvert.
 * Ce sont des projets : ils se reprennent dans le logiciel de rédaction des procédures.
 */

export type TemplateId = "requisition" | "investigations" | "motivation" | "transfert";
export type Mode = "prerempli" | "vierge";

export const TEMPLATES: Record<TemplateId, { label: string; title: string; when: string }> = {
  requisition: {
    label: "Réquisition",
    title: "PROCÈS-VERBAL DE RÉQUISITION",
    when: "Demander à une plateforme le titulaire d'un compte et ses opérations.",
  },
  investigations: {
    label: "Investigations",
    title: "PROCÈS-VERBAL D'INVESTIGATIONS",
    when: "Exploiter le retour d'une plateforme et les flux relevés.",
  },
  motivation: {
    label: "Motivation de saisie",
    title: "PROCÈS-VERBAL D'INVESTIGATIONS / MOTIVATION D'ORDONNANCE DE SAISIE",
    when: "Exposer au magistrat pourquoi saisir les crypto-actifs (art. 706-153 CPP).",
  },
  transfert: {
    label: "Transfert Agrasc",
    title: "PROCÈS-VERBAL DE TRANSFERT D'ACTIFS NUMÉRIQUES",
    when: "Transférer les actifs saisis vers les adresses de l'Agrasc.",
  },
};

/** Informations de l'enquêteur (mémorisées dans cet appareil). */
export interface Identity {
  compagnie: string;
  codeUnite: string;
  /** Grade, NOM et prénom. */
  opj: string;
  residence: string;
  courriel: string;
}

/** Cadre de la commission rogatoire (mémorisé par dossier, dans cet appareil). */
export interface Affaire {
  delegation: string;
  delegationDate: string;
  magistrat: string;
  tribunal: string;
  contre: string;
  pour: string;
  dossierJustice: string;
  parquet: string;
}

/** Champs propres à chaque trame. */
export interface Specific {
  numPv: string;
  /** Réquisition : personne requise (dénomination complète, adresse). */
  requerons: string;
  /** Réquisition : modalité d'envoi. */
  envoi: string;
  /** Réquisition : personne visée (NOM Prénom, date et lieu de naissance), facultatif. */
  personne: string;
  /** Investigations / motivation : plateforme concernée. */
  plateforme: string;
  /** Investigations : nom du fichier reçu en retour. */
  fichier: string;
  /** Transfert : date de l'ordonnance de saisie. */
  ordonnanceDate: string;
  /** Transfert : personne présente (propriétaire ou détenteur). */
  presente: string;
  /** Transfert : appareil depuis lequel le transfert est fait. */
  depuis: string;
  /** Montant par adresse (« ref » → texte libre), pour la motivation et le transfert. */
  montants: Record<string, string>;
}

export interface Target {
  chain: Chain;
  address: string;
  label: string | null;
}

export interface FlowLite {
  chain: Chain;
  from: string;
  to: string;
  txid: string | null;
  time: string | null;
  raw: string | null;
  decimals: number | null;
  asset: string | null;
}

export interface PvInput {
  mode: Mode;
  identity: Identity;
  affaire: Affaire;
  specific: Specific;
  /** Adresses cochées dans le dossier (dans l'ordre d'affichage). */
  targets: Target[];
  flows: FlowLite[];
  /** Réquisition : éléments demandés. */
  mission: string[];
  /** Date du PV ; `null` tant qu'elle n'est pas connue (rendu serveur) : pointillés à la place. */
  now: Date | null;
}

export const EMPTY_IDENTITY: Identity = { compagnie: "", codeUnite: "", opj: "", residence: "", courriel: "" };
export const EMPTY_AFFAIRE: Affaire = {
  delegation: "",
  delegationDate: "",
  magistrat: "Juge d'instruction",
  tribunal: "",
  contre: "",
  pour: "",
  dossierJustice: "",
  parquet: "",
};
export const EMPTY_SPECIFIC: Specific = {
  numPv: "",
  requerons: "",
  envoi: "",
  personne: "",
  plateforme: "",
  fichier: "",
  ordonnanceDate: "",
  presente: "",
  depuis: "",
  montants: {},
};

/** Éléments qu'une plateforme peut fournir (d'après la fiche Binance de l'unité, mise à jour 12/07/2023). */
export const MISSION_ITEMS = [
  "identité",
  "email",
  "numéro de mobile",
  "copie CNI titulaire du compte",
  "historiques de transactions/échanges (en crypto et en FIAT)",
  "logs adresses IP (sans port source)",
  "modèle de l'appareil utilisé et son OS (pas d'IMEI)",
  "les coordonnées bancaires affiliées à ce(s) compte(s) de crypto-actifs",
  "solde actuel du ou des comptes",
] as const;

/** Personnes requises connues, avec la modalité d'envoi indiquée dans les documents de l'unité. */
export const RECIPIENTS: { name: string; requerons: string; envoi: string; note: string }[] = [
  {
    name: "Binance",
    requerons: "Société BINANCE FRANCE SAS (905 060 109 R.C.S. Nanterre), 17 rue de la Vanne, 92120 MONTROUGE",
    envoi:
      "Envoi sur la plateforme : https://app.kodex.us/binance (compte à créer au préalable : https://app.kodex.us/binance/signup)",
    note: "Écrire « société BINANCE FRANCE SAS (905 060 109 R.C.S. Nanterre) ». Demandes complexes ou urgentes (saisie pénale, garde à vue) : investigationsfr@binance.com. Réquisition gratuite. Fiche du 12/07/2023, à revérifier.",
  },
  {
    name: "Coinbase",
    requerons: [
      "CB Payments Ltd, 5 Fleet Place, London, EC4M 7RD",
      "Coinbase Europe Ltd and Coinbase Ireland, 70 Sir John Rogerson's Quay, Dublin D02 R296",
      "Coinbase Germany GmbH, Kurfürstendamm 22, 10719 Berlin, Deutschland",
      "Coinbase Ascending Markets Kenya Limited, P.O. Box 10643, G.P.O. Nairobi, Kenya",
      "Coinbase Singapore Pte. Ltd., One Marina Boulevard, #28-00, Singapore 018989",
    ].join("\n"),
    envoi: "Envoi sur la plateforme : https://app.kodex.us/coinbase-intl/signup",
    note: "Entités et portail repris d'une réquisition d'unité ; à revérifier avant envoi.",
  },
];

/** Conseils de rédaction tirés des exemples d'unité (anonymisés). */
export const TIPS: Record<TemplateId, string[]> = {
  requisition: [
    "Mission précise : lister ce qui est demandé. « Toutes informations utiles » est à proscrire.",
    "On peut fournir à la plateforme : adresse de dépôt, hash de transaction, nom et date de naissance, courriel, téléphone, IP avec horodatage et fuseau, identifiants du compte (UID, Device ID).",
    "Appareils : marque, modèle et système seulement (pas d'IMEI). On peut demander les autres comptes liés aux mêmes appareils.",
  ],
  investigations: [
    "Suivre le plan : objet, identification du compte, flux entrants, flux sortants, conclusion.",
    "Noter la concordance entre l'identité déclarée (KYC) et l'identité connue du mis en cause.",
    "Valoriser les montants en euros au cours du jour de l'opération, et lister les adresses de sortie à investiguer.",
  ],
  motivation: [
    "Contexte, rappel des faits, puis le lien matériel entre le produit de l'infraction et les crypto-actifs.",
    "Lister le portefeuille visé (adresse, réseau, montant) et les mesures à venir.",
    "Conclure par la demande d'autorisation de saisie (art. 706-153 CPP).",
    "Saisie de patrimoine par OPJ (art. 131-21 al. 6 et 7 CP) : exposer les raisons plausibles de soupçonner une disparition imminente des biens (art. 706-148 CPP).",
    "Prévenir l'Agrasc avant l'opération (n° de parquet, magistrat, date prévue, fondements, actifs et blockchains) pour obtenir ses adresses de réception.",
  ],
  transfert: [
    "Les frais (fees) réduisent le montant reçu par l'Agrasc : les indiquer pour chaque saisie.",
    "Heures de la blockchain, hash de chaque transaction et copies d'écran en annexe.",
    "Copie du PV à l'Agrasc ; informer le magistrat du résultat.",
    "Saisie par OPJ : ordonnance de maintien dans les 10 jours, comptés depuis le PV de saisie et de transfert (ou depuis l'envoi du PV à une plateforme établie en France).",
  ],
};

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const longDate = (d: Date) => `${d.getDate() === 1 ? "1er" : d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const shortDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
const utcDay = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : dots(10));
const utcTime = (iso: string | null) => (iso ? `${iso.slice(11, 13)}h${iso.slice(14, 16)} UTC` : dots(6));
const refOf = (t: { chain: Chain; address: string }) => `${t.chain}:${t.address}`;
const amount = (f: FlowLite) =>
  f.raw !== null && f.decimals !== null ? `${formatFr(f.raw, f.decimals)} ${f.asset ?? ""}`.trim() : dots(10);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Construit le PV demandé. */
export function buildPv(id: TemplateId, input: PvInput): PvDoc {
  const blank = input.mode === "vierge";
  const v = (s: string | undefined, n = 24) => (blank || !s?.trim() ? dots(n) : s.trim());
  const i = input.identity;
  const a = input.affaire;
  const s = input.specific;
  const targets = blank ? [] : input.targets;
  const date = blank || !input.now ? dots(20) : longDate(input.now);
  const time = id === "transfert" ? `${dots(4)} heures ${dots(4)} minutes` : dots(12);

  const opening: Block[] = [
    { t: "p", text: `Le ${date} à ${time}.` },
    {
      t: "p",
      text: `Nous soussigné ${v(i.opj, 30)}, Officier de Police Judiciaire en résidence à ${v(i.residence, 20)}.`,
    },
    { t: "p", text: "Vu les articles 16 à 19 et 151 à 154-2 du Code de Procédure Pénale." },
    ...(id === "transfert"
      ? ([
          { t: "p", text: "Vu les articles 706-141 à 706-147 et 706-153 à 706-156 du Code de Procédure Pénale," },
          { t: "p", text: "Vu l'article 131-21 du Code Pénal," },
        ] as Block[])
      : []),
    {
      t: "p",
      text: "Nous trouvant au bureau de notre unité, rapportons les opérations suivantes, que nous avons effectuées en exécution de la commission rogatoire jointe.",
    },
    ...(id === "transfert" ? ([{ t: "p", text: `N° de parquet : ${v(a.parquet, 20)}` }] as Block[]) : []),
    {
      t: "kv",
      rows: [
        [
          "Délégation",
          `n° ${v(a.delegation, 14)} du ${v(a.delegationDate, 12)}\n${v(a.magistrat, 20)} à ${v(a.tribunal, 20)}`,
        ],
        ["Information ouverte contre", v(a.contre, 30)],
        ["Pour", v(a.pour, 40)],
        ["Mission", "Voir commission rogatoire jointe."],
      ],
    },
  ];

  const place = v(i.residence, 16);
  const closing = (label = "L'Officier de Police Judiciaire"): Block[] => [
    { t: "gap", lines: 1 },
    { t: "p", text: `A ${place}, le ${blank || !input.now ? dots(12) : shortDate(input.now)}.`, align: "right" },
    { t: "p", text: label, align: "right" },
    { t: "gap", lines: 3 },
  ];

  let body: Block[];
  if (id === "requisition") body = requisition();
  else if (id === "investigations") body = investigations();
  else if (id === "motivation") body = motivation();
  else body = transfert();

  return {
    header: {
      compagnie: blank || !i.compagnie.trim() ? "Compagnie ou escadron" : i.compagnie.trim(),
      cadre: "COMMISSION ROGATOIRE",
      title: TEMPLATES[id].title,
      codeUnite: blank ? "" : i.codeUnite.trim(),
      numPv: blank ? "" : s.numPv.trim(),
      annee: blank || !input.now ? "" : String(input.now.getFullYear()),
      dossierJustice: blank ? "" : a.dossierJustice.trim(),
      piece: "",
    },
    blocks: [...opening, ...body],
  };

  function addressLine(t: Target) {
    const m = s.montants[refOf(t)]?.trim();
    return `${t.address} (adresse ${CHAIN_LABELS[t.chain]})${m ? ` – ${m}` : ""}`;
  }

  function requisition(): Block[] {
    const items = blank ? [] : input.mission;
    let mission: Block[];
    if (blank) mission = [{ t: "gap", lines: 8 }];
    else {
      const who = s.personne.trim();
      const intro = who
        ? `Bien vouloir nous informer si ${who} possède un compte de crypto-actifs.`
        : targets.length
          ? `Bien vouloir nous indiquer si les adresses suivantes sont rattachées à un ou plusieurs comptes ouverts dans vos livres :`
          : `Bien vouloir nous informer si ${dots(30)} possède un compte de crypto-actifs.`;
      const txs = (t: Target) =>
        input.flows
          .filter((f) => f.chain === t.chain && f.to === t.address && f.txid)
          .slice(0, 6)
          .map((f) => `   transaction ${f.txid}, le ${utcDay(f.time)} à ${utcTime(f.time)}, ${amount(f)}`);
      mission = [
        { t: "p", text: intro },
        ...(!who && targets.length
          ? ([{ t: "list", items: targets.map((t) => [addressLine(t), ...txs(t)].join("\n")) }] as Block[])
          : []),
        {
          t: "p",
          text: "Si réponse positive, bien vouloir nous fournir toutes les informations en votre possession sur ce(s) compte(s) et notamment :",
        },
        { t: "list", items: items.length ? items : [dots(30)] },
      ];
    }
    return [
      { t: "gap", lines: 1 },
      {
        t: "p",
        text: `Article prévoyant la réquisition : ${blank ? dots(40) : "article 99-3 du code de procédure pénale"}`,
      },
      { t: "gap", lines: 1 },
      { t: "p", text: "REQUÉRONS :", bold: true },
      { t: "p", text: blank ? `${dots(60)}\n${dots(60)}` : v(s.requerons, 60), indent: true },
      { t: "gap", lines: 1 },
      { t: "p", text: "MISSION :", bold: true },
      ...mission,
      { t: "gap", lines: 1 },
      { t: "p", text: "Date & Heure de réception :" },
      { t: "p", text: "Rappelons que :", bold: true },
      {
        t: "list",
        items: [
          "Le secret professionnel ne peut être opposé, sauf motif légitime, pour refuser de répondre à la présente réquisition.",
          "Le fait de s'abstenir de répondre dans les meilleurs délais à la présente réquisition est puni d'une amende de 3750 euros. Les personnes morales en sont responsables pénalement, dans les conditions prévues par l'article 121-2 du code pénal.",
          "Le destinataire de la présente réquisition est dépositaire d'une information protégée par le secret de l'enquête judiciaire, dont la révélation est réprimée par l'article 434-7-2 du code pénal.",
        ],
      },
      { t: "p", text: `ENVOI DE LA RÉQUISITION : ${blank ? dots(40) : v(s.envoi, 40)}`, bold: false },
      { t: "p", text: `RETOUR DE LA RÉQUISITION : Envoi par courriel : ${v(i.courriel, 30)}` },
      { t: "gap", lines: 1 },
      { t: "p", text: `PERSONNE RÉCEPTIONNANT LA RÉQUISITION : ${dots(30)}` },
      { t: "p", text: "Déclaration concernant la réquisition :" },
      {
        t: "p",
        text: [
          "( ) Accepte la mission et ne prête pas serment (art. 157 CPP)",
          "( ) Accepte la mission et prête serment d'apporter son concours à la justice en son honneur et conscience.",
          "( ) Refuse la mission et prend connaissance des sanctions encourues (art. R642-1 du CP et 60-1, 60-2 du CPP)",
        ].join("\n"),
      },
      { t: "sign", left: "La personne requise", right: "L'Officier de Police Judiciaire" },
      {
        t: "p",
        text: "Pour un règlement plus rapide de vos mémoires de frais et un suivi en temps réel, saisissez en ligne sur https://chorus-pro.gouv.fr",
      },
      {
        t: "p",
        text: `Coordonnées de l'OPJ requérant : ${blank ? dots(40) : [i.opj.trim(), i.courriel.trim()].filter(Boolean).join(" – ") || dots(40)}`,
      },
      ...closing(),
    ];
  }

  function investigations(): Block[] {
    if (blank) return [{ t: "gap", lines: 1 }, { t: "h", text: "ENQUÊTE" }, { t: "gap", lines: 18 }, ...closing()];
    const subject = targets[0] ?? null;
    const inc = subject ? input.flows.filter((f) => f.chain === subject.chain && f.to === subject.address) : [];
    const out = subject ? input.flows.filter((f) => f.chain === subject.chain && f.from === subject.address) : [];
    const span = (list: FlowLite[]) => {
      const t = list
        .map((f) => f.time)
        .filter((x): x is string => !!x)
        .sort();
      return t.length ? ` Ces opérations s'échelonnent du ${utcDay(t[0])} au ${utcDay(t[t.length - 1])}.` : "";
    };
    const rows = (list: FlowLite[], dir: "in" | "out") =>
      list
        .slice(0, 30)
        .map(
          (f) =>
            `${utcDay(f.time)} à ${utcTime(f.time)} : ${amount(f)} ${dir === "in" ? "depuis" : "vers"} ${dir === "in" ? f.from : f.to}${f.txid ? `\n   transaction ${f.txid}` : ""}`,
        );
    const plat = v(s.plateforme, 16);
    const destinations = [...new Set(out.map((f) => f.to))];
    return [
      { t: "gap", lines: 1 },
      { t: "h", text: "ENQUÊTE" },
      { t: "h", text: "I – OBJET" },
      {
        t: "p",
        text: `Dans le cadre de la présente commission rogatoire, une réquisition judiciaire est adressée à la plateforme d'échanges de crypto-actifs ${plat} aux fins de communication de l'intégralité des informations relatives au compte détenu par ${v(a.contre, 24)}.\nLe retour de réquisition, reçu sous la forme du fichier « ${v(s.fichier, 24)} », fait l'objet de la présente analyse.`,
      },
      { t: "h", text: "II – IDENTIFICATION DU COMPTE" },
      {
        t: "kv",
        rows: (
          [
            "Identité",
            "User ID",
            "Adresse de courriel",
            "Téléphone",
            "Date d'inscription",
            "KYC validé le",
            "Type de KYC",
            "Adresse déclarée",
            "Statut du compte",
            "Double authentification",
            "Adresse IP",
          ] as const
        ).map((k) => [k, k === "Identité" && a.contre.trim() ? a.contre.trim() : dots(30)] as const),
      },
      { t: "p", text: `Concordance avec l'identité du mis en cause : ${dots(50)}` },
      { t: "h", text: "III – ANALYSE DES FLUX ENTRANTS" },
      ...(subject && inc.length
        ? ([
            {
              t: "p",
              text: `Le compte présente ${inc.length} dépôt(s) reçu(s) sur l'adresse de dépôt ${subject.address} (${CHAIN_LABELS[subject.chain]}).${span(inc)}`,
            },
            { t: "list", items: rows(inc, "in") },
          ] as Block[])
        : ([{ t: "gap", lines: 4 }] as Block[])),
      { t: "h", text: "IV – ANALYSE DES FLUX SORTANTS" },
      ...(subject && out.length
        ? ([
            { t: "p", text: `${out.length} retrait(s) depuis l'adresse ${subject.address}.${span(out)}` },
            { t: "list", items: rows(out, "out") },
            { t: "p", text: "Ces adresses devront faire l'objet d'investigations complémentaires :" },
            { t: "list", items: destinations.map((d) => `${d} (adresse ${CHAIN_LABELS[subject.chain]})`) },
          ] as Block[])
        : ([{ t: "gap", lines: 4 }] as Block[])),
      { t: "h", text: "V – CONCLUSION" },
      { t: "p", text: `Au moment de l'extraction des données par ${plat}, le solde du compte est de ${dots(16)}.` },
      { t: "gap", lines: 4 },
      ...closing(),
    ];
  }

  function motivation(): Block[] {
    const flows = blank ? [] : input.flows.filter((f) => f.txid).slice(0, 12);
    return [
      { t: "gap", lines: 1 },
      { t: "h", text: "Contexte" },
      {
        t: "p",
        text: blank
          ? `${dots(80)}\n${dots(80)}`
          : `Dans le cadre de la présente commission rogatoire, au vu de l'analyse ${s.plateforme.trim() ? `du compte ${s.plateforme.trim()}` : "des flux"} ${a.contre.trim() ? `de ${a.contre.trim()}` : ""}, il appert que plusieurs éléments sont susceptibles de caractériser, à son encontre, des faits de ${a.pour.trim() ? lower(a.pour.trim()) : dots(30)}.`.replace(
              / {2,}/g,
              " ",
            ),
      },
      { t: "h", text: "Rappel des faits" },
      ...(flows.length
        ? ([
            { t: "gap", lines: 2 },
            { t: "p", text: "Les investigations sur la blockchain mettent en évidence les flux suivants :" },
            {
              t: "list",
              items: flows.map(
                (f) =>
                  `${utcDay(f.time)} : ${amount(f)} de ${f.from} vers ${f.to} (${CHAIN_LABELS[f.chain]})${f.txid ? `\n   transaction ${f.txid}` : ""}`,
              ),
            },
          ] as Block[])
        : ([{ t: "gap", lines: 6 }] as Block[])),
      { t: "h", text: "Mesures à venir" },
      { t: "gap", lines: 3 },
      { t: "h", text: "PORTEFEUILLE DU MIS EN CAUSE :" },
      targets.length
        ? { t: "list", items: targets.map((t) => addressLine(t)) }
        : { t: "list", items: [dots(50), dots(50)] },
      { t: "gap", lines: 1 },
      {
        t: "p",
        text: "Nous sollicitons, dans le cadre des prérogatives de l'article 706-153 du code de procédure pénale, l'autorisation de procéder à la saisie de ces biens meubles incorporels.",
      },
      ...closing(),
    ];
  }

  function transfert(): Block[] {
    const who = v(s.presente || a.contre, 24);
    const list = targets.length ? targets.map((t) => addressLine(t)) : [dots(50), dots(50)];
    const seizures: (Target | null)[] = targets.length ? targets : [null, null];
    return [
      { t: "gap", lines: 1 },
      { t: "h", text: "ENQUÊTE" },
      {
        t: "p",
        text: `Vu l'ordonnance en date du ${v(s.ordonnanceDate, 12)} du juge d'instruction près le tribunal judiciaire de ${v(a.tribunal, 16)} dont lecture est faite par ${who} afin qu'il en prenne connaissance, nous procédons ce jour au transfert des actifs saisis visés (après notification de l'ordonnance à l'intéressé, une copie lui est remise).`,
      },
      {
        t: "p",
        text: `Nous informons l'intéressé qu'il dispose d'un délai de 10 jours pour faire appel de cette décision auprès du greffe du TJ ${v(a.tribunal, 16)}. Il signe une copie de l'ordonnance de saisie que nous annexons au présent procès-verbal.`,
      },
      {
        t: "p",
        text: "Disons avoir identifié, via des coffres forts numériques, les actifs désignés ci-après sous les adresse(s) :",
      },
      { t: "list", items: list },
      { t: "p", text: `dont ${who} est le propriétaire ou le détenteur.` },
      {
        t: "p",
        text: `À cet effet, nous procédons en vertu de l'ordonnance qui nous a été adressée et en la présence constante de ${who}, au transfert de ces biens sur les adresses de l'Agrasc depuis ${blank || !s.depuis.trim() ? `l'ordinateur de ${dots(20)}` : s.depuis.trim()}.`,
      },
      { t: "sign", left: "La personne présente", right: "L'Officier de police judiciaire" },
      { t: "h", text: "DESCRIPTION DES OPÉRATIONS :" },
      ...seizures.map(
        (t, k) =>
          ({
            t: "p",
            text: `La transaction de « ${t && !blank ? CHAIN_LABELS[t.chain] : `TYPE DE CRYPTO ${k + 1}`} » est effectuée le ${dots(10)} à ${dots(6)} (horaire de la blockchain).`,
          }) as Block,
      ),
      { t: "p", text: "Les transferts d'actifs numériques engendrent des frais (fees)." },
      {
        t: "p",
        text: "En conséquence, le nombre d'actifs numériques effectivement reçu sur le wallet de l'Agrasc sera moindre par rapport à celui transféré depuis le portefeuille de l'intéressé et mentionné dans l'ordonnance du juge (exemple : ordonnance qui saisit 2 BTC, transfert de 2 BTC depuis le portefeuille de l'intéressé, réception sur les adresses du wallet de l'Agrasc de 2 BTC moins les frais).",
      },
      {
        t: "p",
        text: "Dans le tableau joint, pour chaque cryptomonnaie, il est fait mention des frais (fees) et du montant réellement transmis sur les adresses du wallet de l'Agrasc.",
      },
      { t: "p", text: "Disons documenter nos opérations, les copies écran figurent en annexe à la présente pièce." },
      { t: "p", text: "Le tableau situé ci-dessous récapitule l'ensemble des transactions effectuées." },
      { t: "p", text: "Nous transmettons à l'Agrasc copie du présent procès-verbal (crypto.agrasc@agrasc.gouv.fr)." },
      {
        t: "p",
        text: `Nous informons le juge d'instruction près le tribunal judiciaire de ${v(a.tribunal, 16)} du résultat de nos opérations.`,
      },
      { t: "p", text: `Les opérations se terminent le ${dots(10)} à ${dots(6)}.` },
      {
        t: "p",
        text: "Après lecture faite par elle-même, la personne présente signe avec nous le présent procès-verbal.",
      },
      { t: "p", text: `Dont procès-verbal fait et clos à ${place} le ${dots(10)} à ${dots(6)}.`, align: "right" },
      { t: "sign", left: "La personne présente", right: "L'Officier de police judiciaire" },
      ...seizures.map(
        (t, k) =>
          ({
            t: "kv",
            title: `Saisie N°${k + 1}`,
            rows: [
              ["Blockchain", t && !blank ? CHAIN_LABELS[t.chain] : ""],
              ["Crypto-actifs", ""],
              ["Montant mentionné dans l'ordonnance", t && !blank ? (s.montants[refOf(t)]?.trim() ?? "") : ""],
              ["Montant reçu sur les adresses communiquées par l'Agrasc", ""],
              ["Fees", ""],
              ["Hash de transaction", ""],
              ["Adresse de destination (Agrasc)", ""],
            ],
          }) as Block,
      ),
    ];
  }
}
