/**
 * Lexique, suite : sigles des autorités et des services, termes de procédure pénale,
 * normes techniques citées dans le cours. Les sources renvoient au registre src/lib/help/sources.ts.
 */
import type { GlossaryEntry } from "./glossary";

export const EXTRA_TERMS: GlossaryEntry[] = [
  // Autorités et régulation
  {
    id: "casp",
    term: "PSCA (CASP)",
    short: "Prestataire de services sur crypto-actifs agréé au titre du règlement européen MiCA (en anglais : CASP).",
    long: "Garde de cryptos pour le compte de clients, achat ou vente contre des euros, échange entre cryptos, exploitation d'une plateforme de négociation… Agréé dans un pays de l'Union, il peut servir des clients dans toute l'Union. Il identifie ses clients et répond aux réquisitions. Depuis le 1er juillet 2026, c'est le seul statut qui permet de servir des clients en France.",
    see: ["mica", "psan", "amf", "kyc"],
    sources: ["mica", "cmf-psca", "amf-listes-blanches"],
  },
  {
    id: "amf",
    term: "AMF",
    short:
      "Autorité des marchés financiers : elle agrée les prestataires de services sur crypto-actifs en France et publie les listes blanche et noire.",
    long: "La liste blanche recense les prestataires autorisés ; la liste noire, les sites qui proposent des placements sans autorisation. À consulter dès qu'une victime cite une plateforme : une plateforme sur liste noire est un indice fort d'escroquerie.",
    see: ["casp", "psan", "acpr"],
    sources: ["amf-listes-blanches", "amf-listes-noires"],
  },
  {
    id: "acpr",
    term: "ACPR",
    short:
      "Autorité de contrôle prudentiel et de résolution : autorité adossée à la Banque de France qui contrôle les banques et les assurances.",
    long: "Elle veille notamment à la lutte contre le blanchiment dans ces secteurs. Pour les crypto-actifs, elle donnait un avis sur l'enregistrement des PSAN par l'AMF. Elle ne traite pas les litiges individuels.",
    see: ["amf", "psan"],
    sources: ["acpr"],
  },
  {
    id: "gafi",
    term: "GAFI (FATF)",
    short:
      "Groupe d'action financière : organisme international qui fixe les normes de lutte contre le blanchiment, y compris pour les crypto-actifs.",
    long: "Ses recommandations imposent aux plateformes crypto d'identifier leurs clients et de transmettre l'identité de l'expéditeur et du bénéficiaire des transferts (« travel rule »). En anglais : FATF.",
    see: ["travel-rule", "kyc"],
    sources: ["gafi"],
  },
  {
    id: "travel-rule",
    term: "Travel rule",
    short:
      "Obligation pour les plateformes de transmettre l'identité de l'expéditeur et du bénéficiaire avec chaque transfert de crypto-actifs.",
    long: "Dans l'Union, elle s'applique depuis le 30 décembre 2024, sans seuil minimal. Les plateformes conservent ces informations : elles peuvent donc être obtenues par réquisition.",
    see: ["gafi", "casp"],
    sources: ["tfr"],
  },
  {
    id: "dac8",
    term: "DAC8",
    short:
      "Directive européenne qui oblige les plateformes crypto à déclarer à l'administration fiscale les opérations de leurs clients (depuis le 1er janvier 2026).",
    see: ["casp"],
    sources: ["dac8"],
  },
  {
    id: "dacg",
    term: "DACG",
    short:
      "Direction des affaires criminelles et des grâces du ministère de la justice : elle prépare les textes pénaux et les circulaires de politique pénale.",
    long: "Elle a rédigé avec l'Agrasc le guide de saisie et de confiscation des actifs numériques.",
    see: ["agrasc"],
  },
  // Services d'enquête
  {
    id: "comcyber-mi",
    term: "COMCYBER-MI",
    short:
      "Commandement du ministère de l'intérieur dans le cyberespace : il coordonne la lutte contre la cybercriminalité et forme les enquêteurs (CNF-Cyber).",
    long: "Créé fin 2023, il a pris la suite, avec l'Unité nationale cyber de la gendarmerie (UNCyber), de l'ancien commandement de la gendarmerie dans le cyberespace (ComCyberGend).",
    see: ["c3n"],
  },
  {
    id: "uncyber",
    term: "UNCyber",
    short:
      "Unité nationale cyber de la gendarmerie : enquêtes et appui technique cyber d'envergure nationale, créée fin 2023.",
    see: ["c3n", "comcyber-mi"],
  },
  {
    id: "c3n",
    term: "C3N",
    short:
      "Centre de lutte contre les criminalités numériques de la gendarmerie : enquêtes cyber d'envergure nationale, avec un groupe spécialisé crypto.",
    see: ["comcyber-mi", "cnac"],
  },
  {
    id: "cnac",
    term: "CNAC",
    short: "Centre national d'assistance cyber de la gendarmerie : appui opérationnel aux enquêteurs, jour et nuit.",
    see: ["c3n", "guti"],
  },
  {
    id: "guti",
    term: "GUTI",
    short:
      "Guichet unique téléphonie et internet de la gendarmerie : il centralise les réquisitions aux opérateurs et aux fournisseurs de services en ligne.",
    see: ["cnac", "requisition"],
  },
  {
    id: "bl2c",
    term: "BL2C",
    short: "Brigade de lutte contre la cybercriminalité de la préfecture de police de Paris.",
  },
  {
    id: "piac",
    term: "PIAC",
    short:
      "Plateforme d'identification des avoirs criminels : service de police judiciaire qui aide à repérer les biens à saisir, en France et à l'étranger.",
    long: "Elle est le bureau français de recouvrement des avoirs et le point de contact du réseau international CARIN.",
    see: ["carin", "agrasc"],
  },
  {
    id: "carin",
    term: "CARIN",
    short:
      "Camden Asset Recovery Inter-Agency Network : réseau international de praticiens pour identifier et récupérer les avoirs criminels à l'étranger.",
    see: ["piac"],
  },
  {
    id: "onaf",
    term: "ONAF",
    short:
      "Office national antifraude : service d'enquêtes judiciaires des douanes et des finances publiques (fraudes douanières et fiscales, blanchiment).",
    see: ["dnef"],
  },
  {
    id: "dnef",
    term: "DNEF",
    short:
      "Direction nationale d'enquêtes fiscales : service de la DGFiP spécialisé dans la recherche des fraudes fiscales.",
    see: ["onaf"],
  },
  {
    id: "taj",
    term: "TAJ",
    short:
      "Traitement d'antécédents judiciaires : fichier commun police-gendarmerie des personnes mises en cause et des victimes.",
    long: "Utile pour rapprocher une affaire d'autres procédures (même pseudonyme, même adresse crypto citée par d'autres victimes).",
  },
  {
    id: "pharos",
    term: "Pharos",
    short: "Plateforme de signalement des contenus illicites de l'internet, gérée par la police et la gendarmerie.",
  },
  // Procédure pénale
  {
    id: "cp-cpp",
    term: "CP, CPP, CMF",
    short:
      "Code pénal (infractions et peines), code de procédure pénale (règles de l'enquête et du procès), code monétaire et financier.",
    long: "Le code de procédure pénale actuel sera remplacé le 1er janvier 2029 par un code réécrit à droit constant : les numéros d'articles changeront, pas les règles.",
    sources: ["ord-2025-1091"],
  },
  {
    id: "opj",
    term: "OPJ",
    short:
      "Officier de police judiciaire : enquêteur habilité à constater les infractions, placer en garde à vue, perquisitionner, saisir et requérir.",
    see: ["requisition"],
  },
  {
    id: "jld",
    term: "JLD",
    short:
      "Juge des libertés et de la détention : magistrat du siège qui autorise les actes les plus intrusifs de l'enquête et ordonne des saisies pénales.",
    see: ["ordonnance-maintien"],
    sources: ["cpp-saisies-speciales"],
  },
  {
    id: "flagrance",
    term: "Enquête de flagrance",
    short:
      "Enquête ouverte sur un crime ou un délit qui vient de se commettre : pouvoirs renforcés de l'OPJ pendant 8 jours (prolongeables).",
    long: "Les réquisitions s'y font sur le fondement de l'article 60-1 du code de procédure pénale.",
    see: ["enquete-preliminaire", "requisition"],
    sources: ["cpp-60-1"],
  },
  {
    id: "enquete-preliminaire",
    term: "Enquête préliminaire",
    short:
      "Enquête menée sous la direction du procureur hors flagrance : les réquisitions demandent son autorisation (article 77-1-1 du code de procédure pénale).",
    see: ["flagrance", "commission-rogatoire"],
    sources: ["cpp-77-1-1"],
  },
  {
    id: "commission-rogatoire",
    term: "Commission rogatoire",
    short:
      "Délégation d'un juge d'instruction à un OPJ pour accomplir des actes d'enquête à sa place (réquisitions : article 99-3 du code de procédure pénale).",
    long: "Hors de France, la commission rogatoire internationale est une demande d'entraide adressée aux autorités d'un autre État.",
    see: ["entraide"],
    sources: ["cpp-99-3"],
  },
  {
    id: "ordonnance-maintien",
    term: "Ordonnance de maintien",
    short:
      "Décision du juge qui confirme, dans les 10 jours, une saisie faite par un OPJ avec l'autorisation du magistrat ; à défaut, la saisie tombe.",
    see: ["jld", "agrasc"],
    sources: ["cpp-706-154"],
  },
  {
    id: "certificat-gel",
    term: "Certificat de gel",
    short:
      "Formulaire européen qui accompagne une décision de gel française pour la faire exécuter directement dans un autre pays de l'Union.",
    long: "Il remplace la demande d'entraide classique entre pays de l'Union pour les saisies et les confiscations ; les biens restent gelés dans l'État d'exécution.",
    see: ["entraide", "gel"],
    sources: ["ue-2018-1805"],
  },
  {
    id: "dee",
    term: "Décision d'enquête européenne (DEE)",
    short:
      "Demande validée par un magistrat pour faire exécuter un acte d'enquête dans un autre pays de l'Union, par exemple obtenir les données d'une plateforme qui y est établie.",
    long: "Elle remplace l'entraide classique entre pays de l'Union pour les actes d'enquête (art. 694-15 et suivants du code de procédure pénale). Pour un gel, on utilise le certificat de gel.",
    see: ["entraide", "certificat-gel"],
  },
  {
    id: "entraide",
    term: "Entraide pénale internationale (DEPI)",
    short:
      "Demande adressée par un magistrat aux autorités d'un autre État pour obtenir un acte d'enquête ou une saisie (DEPI : demande d'entraide pénale internationale).",
    long: "Nécessaire quand une plateforme étrangère refuse de répondre à une réquisition directe ou pour geler des fonds hors de l'Union. Délais longs : à anticiper.",
    see: ["certificat-gel", "commission-rogatoire"],
  },
  {
    id: "stad",
    term: "STAD",
    short:
      "Système de traitement automatisé de données : tout système informatique. Y accéder ou s'y maintenir frauduleusement est un délit.",
    sources: ["cp-323-1"],
  },
  {
    id: "blanchiment",
    term: "Blanchiment",
    short:
      "Faciliter la justification mensongère de l'origine de biens issus d'un crime ou d'un délit, ou aider à les placer, dissimuler ou convertir.",
    long: "Depuis 2025, une opération réalisée avec un crypto-actif à anonymisation intégrée (ex. Monero) ou par une technique d'opacification est présumée être du blanchiment : c'est au mis en cause de justifier l'origine des fonds.",
    see: ["melangeur", "monero"],
    sources: ["cp-324-1", "cp-324-1-1"],
  },
  {
    id: "confiscation",
    term: "Saisie et confiscation",
    short:
      "La saisie bloque un bien pendant la procédure ; la confiscation, prononcée par le tribunal, en transfère la propriété à l'État.",
    long: "Tout bien confiscable est saisissable. Les cryptos saisies sont transférées à l'Agrasc, qui peut les vendre avant jugement.",
    see: ["agrasc", "ordonnance-maintien"],
    sources: ["cp-131-21", "cpp-saisies-speciales", "loi-warsmann"],
  },
  // Technique
  {
    id: "darknet",
    term: "Darknet",
    short:
      "Partie d'internet accessible seulement avec un logiciel spécial (Tor), qui masque l'adresse des sites et des visiteurs ; on y trouve des marchés illicites.",
  },
  {
    id: "portefeuille-materiel",
    term: "Portefeuille matériel (hardware wallet)",
    short: "Petit boîtier (Ledger, Trezor…) qui garde les clés privées hors d'internet et signe les transactions.",
    long: "Le boîtier seul ne suffit pas toujours : il est protégé par un code PIN, et les fonds se récupèrent ailleurs avec la phrase de récupération. Chercher la feuille ou la plaque où elle est notée.",
    see: ["seed", "portefeuille-logiciel"],
  },
  {
    id: "portefeuille-logiciel",
    term: "Portefeuille logiciel",
    short: "Application de téléphone ou d'ordinateur qui garde les clés (MetaMask, Trust Wallet, Exodus, Electrum…).",
    long: "Sur un téléphone ou un ordinateur saisi, une application ouverte donne accès aux fonds : photographier les adresses et les soldes avant toute manipulation.",
    see: ["portefeuille-materiel", "seed"],
  },
  {
    id: "bip39",
    term: "BIP39",
    short:
      "Norme qui transforme la clé maîtresse d'un portefeuille en 12 ou 24 mots tirés d'une liste fixe : la phrase de récupération.",
    long: "BIP signifie « Bitcoin Improvement Proposal » (proposition d'amélioration de Bitcoin). La même norme sert pour Ethereum, Tron et la plupart des cryptos.",
    see: ["seed", "bip-derivation"],
  },
  {
    id: "bip-derivation",
    term: "BIP44, BIP49, BIP84, BIP86",
    short:
      "Normes qui fixent le chemin de dérivation, donc le format des adresses obtenues à partir d'une même phrase.",
    long: "BIP44 : adresses Bitcoin « 1… » et la plupart des autres réseaux ; BIP49 : « 3… » ; BIP84 : « bc1q… » ; BIP86 : « bc1p… » (Taproot). Une phrase testée avec la mauvaise norme donne des adresses vides.",
    see: ["chemin-derivation", "bip39"],
  },
  {
    id: "segwit",
    term: "SegWit",
    short:
      "Mise à jour de Bitcoin (2017) qui sépare les signatures du reste de la transaction ; adresses « 3… » (compatibles) et « bc1q… » (natives).",
    see: ["taproot", "fork"],
  },
  {
    id: "taproot",
    term: "Taproot",
    short: "Mise à jour de Bitcoin (2021) : adresses « bc1p… », signatures plus compactes et plus discrètes.",
    see: ["segwit"],
  },
  {
    id: "p2sh",
    term: "P2SH",
    short:
      "« Pay to script hash » : format d'adresse Bitcoin « 3… », qui peut cacher une multisignature ou une adresse SegWit compatible.",
    see: ["multisig", "segwit"],
  },
  {
    id: "eip-1559",
    term: "EIP-1559",
    short:
      "Mise à jour d'Ethereum (2021) : les frais comprennent une part de base, détruite, et un pourboire pour le validateur.",
    see: ["gas", "burn"],
  },
  {
    id: "erc721",
    term: "ERC-721",
    short: "Norme des NFT sur Ethereum : chaque jeton est unique et numéroté.",
    see: ["nft", "erc20"],
  },
  {
    id: "pol",
    term: "POL",
    short: "Monnaie du réseau Polygon (anciennement MATIC), qui sert à payer les frais sur ce réseau.",
    see: ["reseau-evm"],
  },
  {
    id: "solana",
    term: "Solana (SOL)",
    short:
      "Blockchain rapide et peu chère, très utilisée pour les jetons spéculatifs (« memecoins ») et les arnaques qui les accompagnent. Monnaie : le SOL.",
    long: "Les adresses Solana font 32 à 44 caractères, sans préfixe ni somme de contrôle : une faute de frappe peut donner une autre adresse valide, vérifiez-la caractère par caractère. Les jetons sont rangés dans des « comptes de jetons » rattachés au portefeuille : Kryptoflux les lit pour vous. Tether et Circle peuvent geler l'USDT et l'USDC sur Solana.",
    see: ["spl", "gel"],
  },
  {
    id: "spl",
    term: "SPL",
    short: "Norme des jetons sur Solana. « USDC (SPL) » = l'USDC qui circule sur Solana.",
    long: "Chaque jeton est détenu par un compte de jetons propre au portefeuille. Si on vous donne l'adresse d'un compte de jetons, la fiche l'indique et renvoie au portefeuille propriétaire.",
    see: ["solana", "jeton"],
  },
  {
    id: "tornado-cash",
    term: "Tornado Cash",
    short:
      "Mélangeur décentralisé sur Ethereum : des contrats reçoivent des dépôts d'un montant fixe et les restituent à d'autres adresses.",
    long: "Les États-Unis l'ont sanctionné en 2022 puis ont levé ces sanctions en 2025. L'utiliser reste un indice d'opacification des fonds.",
    see: ["melangeur", "blanchiment"],
  },
  {
    id: "outils-analyse",
    term: "Logiciels d'analyse de blockchain",
    short:
      "Logiciels commerciaux (Chainalysis, TRM Labs, Elliptic…) dotés de grandes bases d'attribution et d'un traçage automatique.",
    long: "Leurs résultats restent des attributions à confirmer par réquisition, comme ceux de Kryptoflux.",
    see: ["etiquette", "cluster"],
  },
];
