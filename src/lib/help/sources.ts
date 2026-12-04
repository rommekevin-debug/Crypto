/**
 * Registre des sources citées par le cours et le lexique : textes de loi, règlements européens,
 * autorités et supports de formation. Chaque lien a été vérifié (Légifrance, EUR-Lex, sites officiels) ;
 * une source sans lien public a `url: null` et une note qui le dit.
 *
 * Dans les textes, une source se cite avec <<src:identifiant|texte affiché>>.
 *
 * Pour Légifrance, le lien sans date ouvre toujours la version en vigueur de l'article.
 */

export interface Source {
  id: string;
  /** Intitulé complet, affiché dans les listes de sources. */
  title: string;
  /** Éditeur ou site. */
  publisher: string;
  url: string | null;
  note?: string;
}

const LF = "https://www.legifrance.gouv.fr/codes/article_lc/";
const CP = "Code pénal";
const CPP = "Code de procédure pénale";
const LEGIFRANCE = "Légifrance";
const EURLEX = "EUR-Lex (Journal officiel de l'Union européenne)";
/** Recodification du CPP : les articles actuels restent en vigueur jusqu'au 31 décembre 2028. */
const RECODIF = "En vigueur jusqu'au 31 décembre 2028, puis remplacé par le code réécrit (ordonnance n° 2025-1091).";

const art = (id: string, code: string, num: string, legiarti: string, note?: string): Source => ({
  id,
  title: `Article ${num} du ${code.charAt(0).toLowerCase()}${code.slice(1)}`,
  publisher: LEGIFRANCE,
  url: LF + legiarti,
  note,
});

export const SOURCES: Source[] = [
  // Code pénal
  art("cp-131-21", CP, "131-21", "LEGIARTI000045292556"),
  art("cp-312-1", CP, "312-1", "LEGIARTI000006418160"),
  art("cp-313-1", CP, "313-1", "LEGIARTI000006418192"),
  art("cp-314-1", CP, "314-1", "LEGIARTI000042780077"),
  art("cp-321-6", CP, "321-6", "LEGIARTI000006418244"),
  art("cp-323-1", CP, "323-1", "LEGIARTI000047052655"),
  art("cp-323-3", CP, "323-3", "LEGIARTI000030939448"),
  art("cp-323-3-2", CP, "323-3-2", "LEGIARTI000051742358"),
  art("cp-324-1", CP, "324-1", "LEGIARTI000051743092"),
  art("cp-324-1-1", CP, "324-1-1", "LEGIARTI000051740488"),
  // Code de procédure pénale
  art("cpp-41-5", CPP, "41-5", "LEGIARTI000049778610", RECODIF),
  art("cpp-56", CPP, "56", "LEGIARTI000042779588", RECODIF),
  art("cpp-57-1", CPP, "57-1", "LEGIARTI000047053305", RECODIF),
  art("cpp-60-1", CPP, "60-1", "LEGIARTI000047052970", RECODIF),
  art("cpp-77-1-1", CPP, "77-1-1", "LEGIARTI000047052915", RECODIF),
  art("cpp-99-2", CPP, "99-2", "LEGIARTI000051740498", RECODIF),
  art("cpp-99-3", CPP, "99-3", "LEGIARTI000045292559", RECODIF),
  art("cpp-706-154", CPP, "706-154", "LEGIARTI000050370849", RECODIF),
  art("cpp-706-164", CPP, "706-164", "LEGIARTI000032655877", RECODIF),
  {
    id: "cpp-saisies-speciales",
    title: "Code de procédure pénale, titre XXIX « Des saisies spéciales » (articles 706-141 à 706-158)",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006071154/LEGISCTA000022456757/",
    note: RECODIF,
  },
  // Code monétaire et financier
  {
    id: "cmf-l54-10-1",
    title: "Article L. 54-10-1 du code monétaire et financier",
    publisher: LEGIFRANCE,
    url: LF + "LEGIARTI000038509570",
  },
  {
    id: "cmf-psca",
    title: "Code monétaire et financier, chapitre « Prestataires de services sur crypto-actifs »",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072026/LEGISCTA000038509568/",
  },
  // Lois et ordonnances
  {
    id: "loi-pacte",
    title: "Loi n° 2019-486 du 22 mai 2019 relative à la croissance et la transformation des entreprises (loi PACTE)",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/loda/id/JORFTEXT000038496102",
  },
  {
    id: "loi-lopmi",
    title: "Loi n° 2023-22 du 24 janvier 2023 d'orientation et de programmation du ministère de l'intérieur (LOPMI)",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000047046768",
  },
  {
    id: "loi-warsmann",
    title: "Loi n° 2024-582 du 24 juin 2024 améliorant l'efficacité des dispositifs de saisie et de confiscation des avoirs criminels (loi Warsmann)",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000049775573/",
  },
  {
    id: "loi-narcotrafic",
    title: "Loi n° 2025-532 du 13 juin 2025 visant à sortir la France du piège du narcotrafic",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000051734851",
  },
  {
    id: "ord-2025-1091",
    title: "Ordonnance n° 2025-1091 du 19 novembre 2025 portant réécriture du code de procédure pénale (partie législative)",
    publisher: LEGIFRANCE,
    url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000052650320",
    note: "Le nouveau code s'applique au 1er janvier 2029 ; les articles actuels restent en vigueur jusque-là.",
  },
  // Union européenne
  {
    id: "mica",
    title: "Règlement (UE) 2023/1114 du 31 mai 2023 sur les marchés de crypto-actifs (MiCA)",
    publisher: EURLEX,
    url: "https://eur-lex.europa.eu/eli/reg/2023/1114/oj",
  },
  {
    id: "tfr",
    title: "Règlement (UE) 2023/1113 du 31 mai 2023 sur les informations accompagnant les transferts de fonds et de crypto-actifs (« travel rule »)",
    publisher: EURLEX,
    url: "https://eur-lex.europa.eu/eli/reg/2023/1113/oj",
  },
  {
    id: "dac8",
    title: "Directive (UE) 2023/2226 du 17 octobre 2023 (DAC8 : échange d'informations fiscales sur les crypto-actifs)",
    publisher: EURLEX,
    url: "https://eur-lex.europa.eu/eli/dir/2023/2226/oj",
  },
  {
    id: "ue-2018-1805",
    title: "Règlement (UE) 2018/1805 du 14 novembre 2018 concernant la reconnaissance mutuelle des décisions de gel et de confiscation",
    publisher: EURLEX,
    url: "https://eur-lex.europa.eu/eli/reg/2018/1805/oj",
  },
  // Autorités et organismes
  {
    id: "amf-listes-blanches",
    title: "AMF : listes blanches (prestataires de services sur crypto-actifs autorisés)",
    publisher: "Autorité des marchés financiers",
    url: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-blanches",
  },
  {
    id: "amf-listes-noires",
    title: "AMF : listes noires et mises en garde",
    publisher: "Autorité des marchés financiers",
    url: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-noires-et-mises-en-garde",
  },
  {
    id: "acpr",
    title: "ACPR : missions",
    publisher: "Autorité de contrôle prudentiel et de résolution (Banque de France)",
    url: "https://acpr.banque-france.fr/fr/nos-missions",
  },
  {
    id: "tracfin",
    title: "Tracfin : missions, organisation et pouvoirs",
    publisher: "Ministère de l'économie",
    url: "https://www.economie.gouv.fr/tracfin/comprendre-tracfin/les-missions-lorganisation-et-les-pouvoirs-de-tracfin",
  },
  {
    id: "gafi",
    title: "GAFI (FATF) : actifs virtuels et prestataires de services sur actifs virtuels",
    publisher: "Groupe d'action financière",
    url: "https://www.fatf-gafi.org/en/topics/virtual-assets.html",
    note: "Page en anglais.",
  },
  {
    id: "agrasc",
    title: "Agrasc : site de l'Agence de gestion et de recouvrement des avoirs saisis et confisqués",
    publisher: "Agrasc",
    url: "https://agrasc.gouv.fr/",
  },
  // Documents fondateurs
  {
    id: "livre-blanc-btc",
    title: "Satoshi Nakamoto, « Bitcoin : un système de paiement électronique pair-à-pair » (2008), traduction française",
    publisher: "bitcoin.org",
    url: "https://bitcoin.org/files/bitcoin-paper/bitcoin_fr.pdf",
  },
  {
    id: "livre-blanc-eth",
    title: "Livre blanc d'Ethereum (Vitalik Buterin, 2014)",
    publisher: "ethereum.org",
    url: "https://ethereum.org/fr/whitepaper/",
  },
  // Supports de formation
  {
    id: "cnf",
    title: "Centre national de formation cyber (CNF-Cyber, COMCYBER-MI), modules de formation",
    publisher: "Ministère de l'intérieur",
    url: null,
    note: "Support de formation interne, non publié.",
  },
  {
    id: "guide-agrasc",
    title: "Guide de saisie et de confiscation des actifs numériques, DACG/Agrasc (mis à jour en 2024)",
    publisher: "Ministère de la justice et Agrasc",
    url: null,
    note: "Réservé aux enquêteurs et magistrats : espace professionnel du site de l'Agrasc.",
  },
  {
    id: "formation-agrasc",
    title: "Formation Agrasc « L'identification, la saisie et la confiscation des actifs numériques » (2026)",
    publisher: "Agrasc",
    url: null,
    note: "Support de formation interne, non publié.",
  },
];

export const SOURCES_BY_ID: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));

/** Référence d'un chapitre ou d'un terme vers une source, avec une précision facultative (module, fiche…). */
export interface SourceRef {
  id: string;
  detail?: string;
}
