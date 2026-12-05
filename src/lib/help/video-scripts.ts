import type { VideoId } from "./course";

/** Textes des « vidéos » du cours (titre et commentaire de chaque plan) : affichés sous le schéma animé et repris dans l'export PDF. */
export const VIDEO_SCRIPTS: Record<VideoId, { title: string; scenes: string[] }> = {
  "video-transaction": {
    title: "Une transaction bitcoin, pas à pas",
    scenes: [
      "Le portefeuille d'Alice ne contient pas « un solde » : il contient deux pièces reçues auparavant, de 0,3 et 0,5 BTC (des UTXO).",
      "Alice veut payer 0,6 BTC à Bob. Aucune pièce ne suffit seule : la transaction consomme les deux en entrée (0,8 BTC au total).",
      "La transaction crée de nouvelles sorties : 0,6 BTC pour Bob et 0,19 BTC de « monnaie » qui revient à Alice, sur une nouvelle adresse.",
      "La différence (0,01 BTC) n'apparaît nulle part en sortie : ce sont les frais, empochés par le mineur qui inclut la transaction.",
      "La transaction entre dans un bloc, ajouté à la chaîne. Elle est désormais publique et consultable par tous, pour toujours.",
      "Pour l'enquêteur : une sortie « monnaie » revient souvent au payeur. La repérer permet de continuer à suivre ses fonds.",
    ],
  },
  "video-escroquerie": {
    title: "Le trajet de l'argent d'une escroquerie",
    scenes: [
      "La victime achète des cryptos sur une plateforme française, où elle est identifiée. C'est le point de départ, à prouver par ses relevés.",
      "Persuadée d'investir, elle envoie ses fonds à l'adresse donnée par le faux conseiller. Cette adresse appartient à l'escroc.",
      "L'escroc fait transiter les fonds par plusieurs adresses intermédiaires pour brouiller la piste. Chaque saut reste visible sur la blockchain.",
      "Une partie passe par un mélangeur : la trace devient très incertaine. C'est un point de rupture, à signaler comme tel.",
      "L'autre partie arrive sur une plateforme d'échange. Là, l'argent rencontre une identité : celle du titulaire du compte.",
      "La réquisition à la plateforme permet d'identifier le titulaire et de demander le gel des fonds. C'est l'objectif du traçage.",
    ],
  },
  "video-saisie": {
    title: "Saisir par transfert vers l'Agrasc",
    scenes: [
      "En perquisition, on découvre un support : application de portefeuille, Ledger, ou phrase de récupération écrite sur papier.",
      "Avant tout geste : contacter l'Agrasc et le magistrat. Ils confirment que la saisie est possible et fournissent l'adresse de réception.",
      "Avec les codes ou la phrase, on ouvre le portefeuille du mis en cause et on prépare le retrait vers l'adresse de l'Agrasc.",
      "Les fonds partent directement vers l'Agrasc, jamais par un portefeuille d'attente. Le réseau prélève des frais au passage.",
      "On vérifie l'arrivée sur un explorateur public, puis on rédige le PV : adresses, montants, frais, identifiant de transaction, captures.",
    ],
  },
};
