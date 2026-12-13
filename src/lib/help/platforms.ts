/**
 * Annuaire des canaux « forces de l'ordre » publiés par les plateformes et émetteurs.
 * Seuls figurent les liens dont la page officielle a été effectivement consultée à la date indiquée ;
 * pour les autres, aucun canal n'est inventé. À revérifier avant chaque envoi : ces pages changent.
 */
export const PLATFORMS_CHECKED_AT = "2026-12-03";

export interface PlatformEntry {
  name: string;
  kind: "plateforme" | "emetteur";
  /** Page officielle consultée, ou null si aucun canal n'a pu être vérifié. */
  url: string | null;
  channel: string;
  freeze: string | null;
}

export const PLATFORMS: PlatformEntry[] = [
  {
    name: "Binance",
    kind: "plateforme",
    url: "https://www.binance.com/en/support/law-enforcement",
    channel:
      "Portail en ligne (Kodex) réservé aux autorités, demande d'inscription du service. Requêtes urgentes : case « Exigent ». Personne requise : « société BINANCE FRANCE SAS (905 060 109 R.C.S. Nanterre) ». Saisies pénales et demandes urgentes : investigationsfr@binance.com (fiche d'unité du 12/07/2023).",
    freeze: null,
  },
  {
    name: "OKX",
    kind: "plateforme",
    url: "https://www.okx.com/help/okx-law-enforcement-request-guide",
    channel:
      "Portail Kodex ; courriel enforcement@okx.com en cas d'urgence ou d'impossibilité d'accès au portail. Demandes en anglais.",
    freeze: null,
  },
  {
    name: "Crypto.com",
    kind: "plateforme",
    url: "https://help.crypto.com/en/articles/1360625-how-can-law-enforcement-agencies-get-in-touch-with-crypto-com",
    channel: "Portail Kodex ; accusé de réception avec numéro de référence ; réponse visée sous 30 jours.",
    freeze: null,
  },
  {
    name: "KuCoin",
    kind: "plateforme",
    url: "https://www.kucoin.com/legal/requests",
    channel: "« KuCoin Information Request System » : inscription du service, vérification, puis dépôt de la demande.",
    freeze: "Demande de gel prévue (durée à préciser, possibilité ou non d'en informer le client).",
  },
  {
    name: "Bitget",
    kind: "plateforme",
    url: "https://www.bitget.com/terms/legal/12560603800342",
    channel: "Portail Kodex (navigateur Chrome ou Edge) ; type de demande « Emergency » pour l'urgence.",
    freeze: null,
  },
  {
    name: "MEXC",
    kind: "plateforme",
    url: "https://www.mexc.com/support/ticket/submit/law-enforcement-requests",
    channel: "Formulaire « Judicial Assistance » du centre d'assistance (contenu non détaillé publiquement).",
    freeze: null,
  },
  {
    name: "Tether (USDT)",
    kind: "emetteur",
    url: null,
    channel: "Aucun canal public vérifié. Tether gèle des adresses sur demande formelle des autorités.",
    freeze: "Gel d'adresse (liste noire du contrat USDT).",
  },
  {
    name: "Circle (USDC)",
    kind: "emetteur",
    url: null,
    channel: "Aucun canal public vérifié. Circle indique se conformer aux décisions de justice qui la concernent.",
    freeze: "Gel d'adresse (liste noire du contrat USDC).",
  },
  {
    name: "Coinbase",
    kind: "plateforme",
    url: null,
    channel: "Aucun canal vérifié pour la France (formulaire en ligne documenté pour d'autres pays).",
    freeze: null,
  },
  {
    name: "Kraken",
    kind: "plateforme",
    url: null,
    channel: "Aucun canal public vérifié (rapport de transparence uniquement).",
    freeze: null,
  },
  { name: "Bybit", kind: "plateforme", url: null, channel: "Aucun canal public vérifié.", freeze: null },
];

export const NO_CHANNEL_ADVICE =
  "Sans canal vérifié : passez par le référent crypto-actifs ou la cellule cyber de votre unité, qui disposent en général des contacts à jour ; pour une plateforme enregistrée en France (prestataire de services sur actifs numériques), la réquisition s'adresse à son siège.";
