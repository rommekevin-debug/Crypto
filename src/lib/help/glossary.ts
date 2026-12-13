import { EXTRA_TERMS } from "./glossary-more";

/**
 * Lexique pour enquêteurs non spécialistes. Chaque terme a une définition courte (bulle d'aide)
 * et, si utile, une explication plus longue et un exemple (page Aide).
 */
export interface GlossaryEntry {
  id: string;
  term: string;
  short: string;
  long?: string;
  example?: string;
  see?: string[];
  /** Sources officielles (registre src/lib/help/sources.ts), affichées en liens. */
  sources?: string[];
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: "blockchain",
    term: "Blockchain",
    short:
      "Registre public où toutes les transactions d'une cryptomonnaie sont inscrites, consultable par tous et non modifiable.",
    long: "Chaque cryptomonnaie a sa blockchain : Bitcoin, Ethereum, Tron… On peut y lire toutes les transactions depuis l'origine, mais on n'y voit pas l'identité des personnes : seulement des adresses. C'est pour cela qu'il faut ensuite rattacher une adresse à une personne (réquisition à une plateforme, saisie, aveu…).",
    see: ["adresse", "transaction", "explorateur"],
  },
  {
    id: "adresse",
    term: "Adresse",
    short: "Identifiant public d'un portefeuille, comparable à un numéro de compte (ex. bc1q…, 0x…, T…).",
    long: "Une adresse reçoit et envoie des fonds. Une même personne peut avoir des centaines d'adresses, et une plateforme d'échange des millions. Une adresse ne révèle pas l'identité de son détenteur. Elle se recopie toujours en entier : un seul caractère faux désigne une autre adresse (le site vérifie la somme de contrôle).",
    example: "Bitcoin : bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq — Ethereum : 0xd8dA6BF2… — Tron : TNiq9AXB…",
    see: ["portefeuille", "somme-controle"],
  },
  {
    id: "portefeuille",
    term: "Portefeuille (wallet)",
    short: "Logiciel ou appareil qui détient les clés permettant de dépenser les fonds d'une ou plusieurs adresses.",
    long: "Le portefeuille peut être une application de téléphone, un boîtier (Ledger, Trezor…) ou un compte sur une plateforme d'échange (dans ce cas, c'est la plateforme qui détient les clés). Saisir le portefeuille, ou sa phrase de récupération (12 ou 24 mots), permet de saisir les fonds.",
    see: ["adresse", "plateforme"],
  },
  {
    id: "transaction",
    term: "Transaction",
    short: "Opération inscrite sur la blockchain qui déplace des fonds d'une adresse à une autre.",
    long: "Une transaction a un identifiant unique (txid), une date, un montant et des adresses d'origine et de destination. Une fois confirmée, elle ne peut plus être annulée.",
    see: ["txid", "bloc", "confirmation"],
  },
  {
    id: "txid",
    term: "txid (identifiant de transaction)",
    short:
      "Numéro unique d'une transaction (longue suite de chiffres et de lettres). Il permet de la retrouver sur n'importe quel explorateur.",
    long: "Le txid (ou « hash » de transaction) est la référence à citer dans un procès-verbal ou une réquisition. Le lien ↗ à côté l'ouvre sur un explorateur public, pour vérification indépendante.",
    see: ["explorateur"],
  },
  {
    id: "bloc",
    term: "Bloc",
    short: "Paquet de transactions ajouté à la blockchain. Son numéro (hauteur) date la transaction de façon certaine.",
    see: ["confirmation"],
  },
  {
    id: "confirmation",
    term: "Confirmée / non confirmée",
    short:
      "Confirmée : inscrite dans un bloc, définitive. Non confirmée : en attente, elle peut encore échouer ou être remplacée.",
  },
  {
    id: "utc",
    term: "UTC",
    short:
      "Temps universel. Toutes les heures du site sont en UTC : ajouter 1 h en hiver et 2 h en été pour l'heure de Paris.",
    example: "2026-07-14 10:00:00 UTC = 12 h 00 à Paris (heure d'été).",
  },
  {
    id: "explorateur",
    term: "Explorateur public",
    short:
      "Site web qui affiche le contenu d'une blockchain (ex. mempool.space, Blockscout, Tronscan). Sert à vérifier un résultat de façon indépendante.",
  },
  {
    id: "solde",
    term: "Solde",
    short: "Montant détenu par l'adresse au moment de la consultation. Il peut changer à tout moment.",
    long: "Le solde ne dit rien de l'argent qui est passé par l'adresse : une adresse peut avoir reçu des millions et être vide aujourd'hui. Pour suivre l'argent, il faut regarder les transactions.",
  },
  {
    id: "entrant-sortant",
    term: "Entrant / sortant",
    short:
      "Entrant : l'adresse consultée a reçu des fonds. Sortant : elle en a envoyé. « Depuis » et « Vers » indiquent l'autre adresse.",
    see: ["contrepartie"],
  },
  {
    id: "contrepartie",
    term: "Contrepartie",
    short:
      "L'autre adresse d'une transaction : celle qui a envoyé (pour un entrant) ou celle qui a reçu (pour un sortant). La toucher ouvre sa fiche.",
  },
  {
    id: "btc",
    term: "Bitcoin (BTC)",
    short: "Première cryptomonnaie. 1 BTC = 100 000 000 satoshis. Adresses commençant par 1, 3 ou bc1.",
    see: ["satoshi", "entrees-sorties"],
  },
  { id: "satoshi", term: "Satoshi", short: "Plus petite unité du bitcoin : 0,00000001 BTC." },
  {
    id: "eth",
    term: "Ethereum (ETH)",
    short:
      "Deuxième blockchain. Sa monnaie est l'ether (ETH). On y trouve aussi de nombreux jetons, dont l'USDT. Adresses en 0x…",
    see: ["jeton", "erc20"],
  },
  {
    id: "reseau-evm",
    term: "Réseaux compatibles Ethereum",
    short:
      "Base, Arbitrum, Polygon et BNB Chain fonctionnent comme Ethereum : une même adresse 0x existe sur chacun, avec un solde et un historique différents.",
    long: "Si la victime a payé « sur Base », « sur Polygon » ou « sur BNB Chain » (aussi appelé BSC ou BEP-20, indiqué dans son application ou son relevé de plateforme), choisissez ce réseau en haut de la fiche. En cas de doute, consultez chaque réseau : un historique vide signifie que l'adresse n'y a pas servi.",
  },
  {
    id: "ltc",
    term: "LTC (Litecoin)",
    short:
      "Cryptomonnaie proche du bitcoin, souvent utilisée pour ses frais faibles. Ses adresses commencent par L, M ou ltc1.",
  },
  {
    id: "valeur-euros",
    term: "Valeur en euros",
    short:
      "Estimation : montant × cours moyen en euros du jour (UTC) de la transaction, relevé sur la plateforme Kraken.",
    long: "Indicatif seulement : le cours varie pendant la journée et d'une plateforme à l'autre. Pour le préjudice, retenez les sommes réellement versées par la victime (relevés bancaires). Pour les dates de plus de deux ans, la moyenne de la semaine est utilisée (marquée « s »). Seuls les actifs natifs et les USDT / USDC officiels sont valorisés : un jeton qui imite leur nom n'a aucune valeur garantie.",
  },
  {
    id: "gel",
    term: "Gel de jetons stables",
    short:
      "Tether (USDT) et Circle (USDC) peuvent bloquer une adresse : ses jetons ne peuvent plus bouger. Ils le font sur demande d'une autorité.",
    long: "C'est la seule saisie possible directement « sur la blockchain », et elle doit être rapide : tant que l'adresse n'est pas bloquée, les fonds peuvent partir en quelques secondes. Bitcoin, Ether ou TRX ne peuvent pas être gelés de cette façon ; il faut alors viser la plateforme où ils arrivent.",
    see: ["usdt", "usdc", "requisition"],
  },
  {
    id: "monero",
    term: "Monero (XMR)",
    short:
      "Cryptomonnaie « confidentielle » : l'expéditeur, le destinataire et le montant sont masqués. On ne peut pas la suivre sur la blockchain.",
    long: "Ce qui reste exploitable : les points d'entrée et de sortie (achat ou vente de Monero sur une plateforme, conversion BTC/USDT ↔ XMR dans un service d'échange instantané), qui se suivent du côté Bitcoin, Ethereum ou Tron et se requièrent ; et, sur un portefeuille saisi, la « clé de visualisation » qui révèle les paiements reçus (exploitation technique spécialisée).",
    see: ["plateforme", "requisition", "melangeur"],
  },
  {
    id: "trx",
    term: "Tron (TRX)",
    short:
      "Blockchain très utilisée pour l'USDT, car les frais y sont faibles. Sa monnaie est le TRX. Adresses en T… (34 caractères).",
    long: "Beaucoup d'escroqueries (faux placements, arnaques sentimentales) font circuler l'USDT sur Tron. Pour envoyer de l'USDT, une adresse Tron doit d'abord détenir un peu de TRX pour payer les frais (« énergie »).",
    see: ["usdt", "trc20"],
  },
  {
    id: "jeton",
    term: "Jeton (token)",
    short:
      "Monnaie créée par un programme (contrat) sur une blockchain existante, comme l'USDT sur Ethereum ou sur Tron.",
    long: "Un même jeton peut exister sur plusieurs blockchains : l'USDT sur Ethereum (ERC-20) et l'USDT sur Tron (TRC-20) ne sont pas interchangeables directement. N'importe qui peut créer un jeton portant le nom « USDT » : seul le contrat officiel compte (le site n'affiche dans l'onglet USDT que le contrat officiel).",
    see: ["contrat", "usdt"],
  },
  {
    id: "usdt",
    term: "USDT (Tether)",
    short:
      "Jeton « stable » qui vaut environ 1 dollar. Très utilisé pour les transferts et les escroqueries. 1 USDT = 1 000 000 unités.",
    long: "La société Tether peut geler des USDT détenus par une adresse : une demande de gel peut être adressée à Tether dans le cadre d'une procédure.",
    see: ["stablecoin", "trc20", "erc20"],
  },
  {
    id: "usdc",
    term: "USDC",
    short: "Autre jeton « stable » (environ 1 dollar), émis par la société Circle, qui peut aussi geler des fonds.",
  },
  {
    id: "stablecoin",
    term: "Stablecoin",
    short: "Jeton dont la valeur suit une monnaie classique, en général le dollar (USDT, USDC).",
  },
  {
    id: "erc20",
    term: "ERC-20",
    short: "Norme des jetons sur Ethereum. « USDT (ERC-20) » = l'USDT qui circule sur Ethereum.",
  },
  { id: "trc20", term: "TRC-20", short: "Norme des jetons sur Tron. « USDT (TRC-20) » = l'USDT qui circule sur Tron." },
  {
    id: "contrat",
    term: "Contrat (smart contract)",
    short:
      "Programme installé sur la blockchain, qui a lui-même une adresse. Un jeton, une plateforme d'échange décentralisée ou un mélangeur sont des contrats.",
  },
  {
    id: "frais",
    term: "Frais",
    short: "Somme payée au réseau pour faire passer une transaction. Elle est déduite de l'envoyeur.",
  },
  {
    id: "entrees-sorties",
    term: "Entrées et sorties (Bitcoin)",
    short:
      "Une transaction Bitcoin prend des fonds de plusieurs adresses (entrées) et les répartit vers plusieurs adresses (sorties). Le site les montre toutes.",
    long: "Il n'y a pas de « de A vers B » unique : on lit « ces adresses ont payé, ces adresses ont reçu ». Une des sorties est souvent la « monnaie » rendue à l'envoyeur, sur une nouvelle adresse lui appartenant. Le montant affiché est la variation nette de l'adresse consultée.",
    see: ["entree-commune", "monnaie-rendue"],
  },
  {
    id: "monnaie-rendue",
    term: "Monnaie rendue (change)",
    short:
      "Sortie d'une transaction Bitcoin qui revient à l'envoyeur, comme la monnaie rendue en caisse. Elle appartient souvent à la même personne.",
  },
  {
    id: "entree-commune",
    term: "Heuristique des entrées communes",
    short:
      "Quand plusieurs adresses paient ensemble une même transaction Bitcoin, elles appartiennent probablement au même portefeuille. C'est un indice (Probable), pas une preuve.",
    long: "L'indice tombe en défaut pour les CoinJoin (plusieurs personnes paient ensemble volontairement) et pour certains services. Le site ne regroupe jamais automatiquement : il propose, l'enquêteur décide.",
    see: ["coinjoin"],
  },
  {
    id: "coinjoin",
    term: "CoinJoin",
    short:
      "Transaction Bitcoin où plusieurs personnes mélangent leurs fonds pour brouiller les pistes. Reconnaissable à de nombreuses sorties de même montant.",
    see: ["melangeur"],
  },
  {
    id: "melangeur",
    term: "Mélangeur (mixer)",
    short:
      "Service qui mélange les fonds de nombreux utilisateurs pour casser le lien entre l'origine et la destination (ex. Tornado Cash).",
    long: "Après un mélangeur, le suivi devient très incertain : tout lien établi au-delà relève au mieux de l'hypothèse.",
  },
  {
    id: "pont",
    term: "Pont (bridge)",
    short: "Service qui fait passer des fonds d'une blockchain à une autre (ex. d'Ethereum vers Tron ou Arbitrum).",
    long: "Les fonds « disparaissent » d'un côté et réapparaissent de l'autre, sur une autre blockchain, souvent quelques minutes plus tard et pour un montant proche (moins les frais). Le lien entre les deux côtés n'est pas inscrit sur une seule blockchain : il reste une hypothèse tant qu'il n'est pas confirmé (explorateur du pont, réquisition).",
    see: ["point-rupture", "reseau-evm"],
  },
  {
    id: "echange-decentralise",
    term: "Échange décentralisé (DEX)",
    short:
      "Programme sur la blockchain qui échange un jeton contre un autre (Uniswap, SushiSwap, Curve…), sans société ni compte client.",
    long: "Un échange (« swap ») ne casse pas la piste : la transaction montre ce qui part et ce qui revient. Mais l'actif change (USDT devient ETH, par exemple) : il faut suivre le nouvel actif. Aucune réquisition d'identité n'est possible auprès d'un échange décentralisé.",
    see: ["point-rupture", "jeton"],
  },
  {
    id: "point-rupture",
    term: "Point de rupture",
    short:
      "Endroit où le lien entre fonds entrants et sortants se perd ou change de nature : mélangeur, CoinJoin, pont, échange de jetons.",
    long: "Au-delà d'un mélangeur, d'un CoinJoin ou d'un pont, tout rapprochement est au mieux une hypothèse. Après un échange décentralisé, la piste continue mais avec un autre actif. Notez ces passages : ils caractérisent souvent une volonté de dissimulation.",
    see: ["melangeur", "coinjoin", "pont", "echange-decentralise"],
  },
  {
    id: "plateforme",
    term: "Plateforme d'échange",
    short:
      "Entreprise qui échange des cryptomonnaies contre des euros (Binance, Coinbase, Kraken…). Elle connaît souvent l'identité de ses clients : c'est la cible des réquisitions.",
    long: "Quand les fonds arrivent sur une adresse de plateforme, la piste « blockchain » s'arrête : il faut requérir la plateforme (adresse de dépôt, txid, date et montant) pour obtenir le titulaire du compte.",
    see: ["adresse-depot", "requisition"],
  },
  {
    id: "adresse-depot",
    term: "Adresse de dépôt",
    short:
      "Adresse attribuée par une plateforme à un client précis pour qu'il y envoie des fonds. Elle désigne donc un compte client.",
  },
  {
    id: "requisition",
    term: "Réquisition",
    short:
      "Demande officielle d'informations (ici à une plateforme ou à un émetteur de jeton) qui permet de confirmer une attribution « Probable ».",
  },
  {
    id: "ofac",
    term: "OFAC / liste SDN",
    short:
      "Service du Trésor américain qui publie la liste des personnes et entités sanctionnées (liste SDN), avec certaines de leurs adresses crypto.",
    long: "Une inscription OFAC est une mesure américaine. Il faut vérifier aussi les mesures de gel européennes et françaises (registre national des gels de la DG Trésor).",
  },
  {
    id: "etiquette",
    term: "Étiquette",
    short:
      "Nom attribué à une adresse (ex. « Binance 14 », « Sanction OFAC »), avec sa source et son niveau de certitude.",
    long: "Une étiquette publique est un indice : elle doit être confirmée (réquisition) avant d'être présentée comme établie. Vous pouvez poser vos propres étiquettes dans le dossier.",
    see: ["certitude"],
  },
  {
    id: "certitude",
    term: "Niveaux de certitude",
    short: "Établi : constaté ou confirmé. Probable : indice sérieux à confirmer. Hypothèse : piste de travail.",
    long: "Établi : lu directement sur la blockchain (une transaction), issu d'une source officielle (OFAC) ou confirmé par réquisition. Probable : étiquette de provenance non vérifiée, heuristique (entrées communes). Hypothèse : rapprochement fait par l'enquêteur, non vérifié. Ces niveaux apparaissent sur les étiquettes et sur chaque flux du graphe.",
  },
  {
    id: "graphe",
    term: "Graphe des flux",
    short:
      "Schéma où chaque rond est une adresse et chaque flèche un transfert de fonds. Il se construit avec le bouton « Ajouter au graphe » des transactions.",
    long: "Trait plein : flux établi. Tirets : probable. Pointillés : hypothèse. Touchez une flèche pour modifier sa certitude ou ajouter une note ; touchez une adresse pour ouvrir sa fiche.",
  },
  {
    id: "sosie",
    term: "Adresse piège (empoisonnement d'adresse)",
    short:
      "Adresse fabriquée pour ressembler à une vraie (mêmes premiers et derniers caractères), qui envoie un montant infime pour piéger la victime au prochain copier-coller.",
    long: "Ces micro-transferts (0 ou 0,01 USDT…) n'ont souvent aucun lien avec l'affaire : ne pas les suivre sans raison. Le site signale les adresses « sosies » repérées dans une liste.",
  },
  {
    id: "somme-controle",
    term: "Somme de contrôle",
    short:
      "Code intégré à l'adresse qui permet de détecter une faute de frappe. Si elle est fausse, le site refuse l'adresse.",
  },
  {
    id: "sha256",
    term: "Empreinte SHA-256",
    short:
      "Code de 64 caractères calculé à partir d'un fichier : si un seul caractère du fichier change, l'empreinte change. Elle prouve qu'un fichier n'a pas été modifié.",
    example:
      "Notez l'empreinte de l'export dans le procès-verbal : elle permettra de vérifier plus tard que le fichier est intact.",
  },
  {
    id: "journal",
    term: "Journal (signé)",
    short:
      "Liste horodatée de toutes les consultations du dossier, chacune signée par le serveur : on peut prouver ce qui a été consulté, quand et auprès de quelle source.",
  },
  {
    id: "reponse-brute",
    term: "Réponse brute",
    short:
      "Réponse exacte de la source (en format JSON), conservée dans le dossier avec son empreinte, pour pouvoir vérifier le résultat plus tard.",
  },
  {
    id: "dossier",
    term: "Dossier",
    short:
      "Regroupe les adresses consultées, les étiquettes, le graphe, les notes et le journal d'une procédure. Enregistré dans cet appareil ; l'export en fichier sert de sauvegarde.",
  },
  {
    id: "cle-privee",
    term: "Clé privée",
    short:
      "Secret qui permet de signer, donc de dépenser, les fonds d'une adresse. Ne se communique jamais : qui la détient contrôle les fonds.",
    see: ["cle-publique", "seed", "signature"],
  },
  {
    id: "cle-publique",
    term: "Clé publique",
    short:
      "Clé calculée à partir de la clé privée, dont on tire l'adresse. Elle permet de voir et de vérifier, jamais de dépenser.",
    long: "Une clé publique « étendue » (xpub, ypub, zpub) permet de recalculer toutes les adresses d'un portefeuille : on peut alors le suivre en lecture seule (« watch-only ») sans pouvoir déplacer les fonds.",
    see: ["cle-privee", "derivation"],
  },
  {
    id: "seed",
    term: "Seed (phrase de récupération)",
    short: "Suite de 12 ou 24 mots anglais d'où sont tirées toutes les clés et toutes les adresses d'un portefeuille.",
    long: "Chaîne logique : phrase de 12 ou 24 mots → graine (seed) → clés → adresses. Avec la même phrase, n'importe quel logiciel compatible recrée le même portefeuille, sur tous les réseaux qu'il gère (Bitcoin, Ethereum, Tron…).",
    see: ["cle-privee", "derivation", "portefeuille"],
  },
  {
    id: "derivation",
    term: "Dérivation",
    short:
      "Calcul qui produit, de façon toujours identique, des clés et des adresses à partir de la phrase de récupération.",
    see: ["chemin-derivation", "seed"],
  },
  {
    id: "chemin-derivation",
    term: "Chemin de dérivation",
    short:
      "« Adresse » d'une clé dans le portefeuille, de la forme m/84'/0'/0'/0/0. Il dit quel réseau et quel format d'adresse produire.",
    long: "Le premier nombre donne le format (44 = classique, 49 = SegWit compatible, 84 = SegWit natif, 86 = Taproot), le deuxième le réseau (0 = Bitcoin, 2 = Litecoin, 60 = Ethereum et réseaux compatibles, 195 = Tron), le dernier le numéro de l'adresse. Deux logiciels qui n'utilisent pas le même chemin affichent des adresses différentes avec la même phrase.",
    example: "m/44'/60'/0'/0/0 : première adresse Ethereum d'une phrase.",
    see: ["derivation", "seed"],
  },
  {
    id: "utxo",
    term: "UTXO",
    short:
      "« Sortie non dépensée » : un montant reçu sur une adresse Bitcoin et pas encore dépensé. Le solde d'une adresse est la somme de ses UTXO.",
    long: "Une transaction Bitcoin consomme des UTXO entiers (les entrées) et en crée de nouveaux (les sorties). C'est pour cela qu'il y a souvent une monnaie rendue.",
    see: ["entrees-sorties", "monnaie-rendue"],
  },
  {
    id: "mempool",
    term: "Mempool",
    short: "Salle d'attente des transactions envoyées mais pas encore incluses dans un bloc.",
    long: "Une transaction en mempool a 0 confirmation. Si les frais proposés sont trop bas, elle peut y rester longtemps, voire être abandonnée.",
    see: ["confirmation", "frais"],
  },
  {
    id: "minage",
    term: "Minage",
    short:
      "Sur Bitcoin, travail de calcul qui permet d'ajouter un bloc à la chaîne ; le gagnant reçoit des bitcoins neufs et les frais.",
    see: ["pow", "bloc"],
  },
  {
    id: "noeud",
    term: "Nœud",
    short: "Ordinateur qui garde une copie de la blockchain, vérifie les transactions et les relaie aux autres.",
  },
  {
    id: "pow",
    term: "Preuve de travail (PoW)",
    short:
      "Mode de fonctionnement de Bitcoin (et Litecoin) : les mineurs dépensent de la puissance de calcul pour avoir le droit d'écrire le bloc suivant.",
    see: ["minage", "pos"],
  },
  {
    id: "pos",
    term: "Preuve d'enjeu (PoS)",
    short:
      "Mode de fonctionnement d'Ethereum : des validateurs immobilisent de la monnaie en garantie pour avoir le droit de valider les blocs.",
    see: ["validateur", "pow", "staking"],
  },
  {
    id: "validateur",
    term: "Validateur",
    short:
      "Sur une blockchain en preuve d'enjeu (Ethereum), participant qui a bloqué des fonds en garantie et valide les nouveaux blocs.",
  },
  {
    id: "gas",
    term: "Gas",
    short:
      "Unité qui mesure le travail d'une transaction sur Ethereum et les réseaux compatibles ; les frais = gas consommé × prix du gas, payés en ETH (ou POL…).",
    see: ["frais", "contrat"],
  },
  {
    id: "sat-vb",
    term: "sat/vB",
    short:
      "Taux de frais Bitcoin : satoshis payés par unité de taille de la transaction. Plus il est élevé, plus la transaction passe vite.",
    see: ["satoshi", "frais", "mempool"],
  },
  {
    id: "cex",
    term: "CEX (plateforme centralisée)",
    short:
      "Plateforme d'échange tenue par une société (Binance, Coinbase, Kraken…) : elle détient les fonds de ses clients et connaît leur identité.",
    see: ["plateforme", "echange-decentralise"],
  },
  {
    id: "swap",
    term: "Swap",
    short:
      "Échange direct d'une cryptomonnaie contre une autre (ex. ETH → USDC), souvent sur une plateforme décentralisée, sans passer par un compte.",
    see: ["echange-decentralise", "point-rupture"],
  },
  {
    id: "defi",
    term: "DeFi (finance décentralisée)",
    short:
      "Services financiers fournis par des contrats (échange, prêt, placement) sans société qui tient les comptes ni vérifie l'identité.",
    see: ["contrat", "pool-liquidite", "staking"],
  },
  {
    id: "pool-liquidite",
    term: "Pool de liquidité",
    short:
      "Réserve de deux jetons déposée dans un contrat (ex. Uniswap) qui permet aux autres de faire des swaps ; les déposants touchent une part des frais.",
    long: "Des fonds « disparus » d'une adresse peuvent simplement être déposés dans un pool ou en staking : ils n'apparaissent plus dans le solde, mais restent récupérables par leur propriétaire.",
    see: ["defi", "swap"],
  },
  {
    id: "staking",
    term: "Staking",
    short:
      "Immobiliser des cryptomonnaies dans un contrat ou chez une plateforme pour toucher une rémunération ; les fonds restent la propriété du déposant.",
  },
  {
    id: "cluster",
    term: "Cluster (regroupement)",
    short:
      "Ensemble d'adresses que l'on pense contrôlées par la même entité (indices : entrée commune, monnaie rendue…). C'est une déduction, jamais une certitude.",
    see: ["entree-commune", "certitude"],
  },
  {
    id: "on-chain",
    term: "On-chain / off-chain",
    short:
      "On-chain : ce qui est inscrit dans la blockchain et visible de tous. Off-chain : ce qui se passe hors de la blockchain (mouvements internes d'une plateforme, identité des clients), visible seulement par réquisition.",
    see: ["plateforme", "requisition"],
  },
  {
    id: "signature",
    term: "Signature numérique",
    short:
      "Preuve, calculée avec la clé privée, que le détenteur de l'adresse a bien autorisé la transaction. Tout le monde peut la vérifier avec la clé publique.",
    see: ["cle-privee", "cle-publique"],
  },
  {
    id: "hachage",
    term: "Hachage (empreinte)",
    short:
      "Calcul qui transforme n'importe quelle donnée en une empreinte de taille fixe ; la moindre modification change toute l'empreinte. Sert à sceller les blocs et à identifier les transactions (txid).",
    see: ["sha256", "txid", "bloc"],
  },
  {
    id: "chiffrement-asymetrique",
    term: "Chiffrement asymétrique",
    short:
      "Technique à deux clés liées : ce que l'une chiffre ou signe, seule l'autre peut le déchiffrer ou le vérifier.",
    long: "On chiffre avec la clé publique du destinataire pour que lui seul lise ; on signe avec sa propre clé privée pour que tout le monde vérifie l'auteur. Les cryptomonnaies utilisent surtout la signature : les transactions ne sont pas chiffrées, elles sont publiques.",
    see: ["cle-privee", "cle-publique", "signature"],
  },
  {
    id: "nonce",
    term: "Nonce",
    short: "Nombre que le mineur fait varier jusqu'à obtenir une empreinte de bloc valide (« number used once »).",
    long: "Sur Ethereum, le mot désigne aussi le compteur des transactions envoyées par une adresse : la 1re a le nonce 0, la 2e le nonce 1… Il indique combien de transactions une adresse a déjà émises.",
    see: ["minage", "pow"],
  },
  {
    id: "halving",
    term: "Halving",
    short: "Division par deux de la récompense des mineurs Bitcoin, tous les 210 000 blocs (environ quatre ans).",
    long: "50 BTC par bloc en 2009, 25 en 2012, 12,5 en 2016, 6,25 en 2020, 3,125 depuis avril 2024. C'est ce qui plafonne le nombre total de bitcoins à 21 millions.",
    see: ["minage", "transaction-coinbase"],
  },
  {
    id: "fork",
    term: "Fork",
    short: "Mise à jour des règles d'une blockchain. Un hard fork peut séparer la chaîne en deux monnaies.",
    long: "Soft fork : changement compatible, la chaîne reste unique (SegWit, Taproot). Hard fork : changement incompatible ; si une partie du réseau refuse, deux chaînes coexistent (Bitcoin Cash en 2017). Les adresses existant avant la séparation détiennent alors des fonds sur les deux chaînes.",
    example: "Une adresse Bitcoin de 2016 peut encore détenir des BCH jamais déplacés.",
  },
  {
    id: "transaction-coinbase",
    term: "Transaction coinbase",
    short:
      "Première transaction d'un bloc : elle crée de nouveaux bitcoins pour payer le mineur. Elle n'a pas d'expéditeur.",
    long: "À ne pas confondre avec la plateforme Coinbase. Une adresse qui reçoit des transactions coinbase appartient à un mineur ou à un groupement de mineurs (pool).",
    see: ["minage", "halving"],
  },
  {
    id: "xpub",
    term: "xpub (clé publique étendue)",
    short:
      "Clé qui permet de calculer toutes les adresses d'un portefeuille, sans pouvoir dépenser. Commence par xpub, ypub ou zpub.",
    long: "Son pendant privé, la xprv (ou yprv, zprv), donne le contrôle de tout le portefeuille. Une xpub trouvée en perquisition révèle l'ensemble des adresses et des soldes, en lecture seule.",
    see: ["seed", "derivation", "chemin-derivation"],
  },
  {
    id: "passphrase",
    term: "Passphrase (25e mot)",
    short:
      "Mot secret facultatif ajouté à la phrase de récupération. Avec lui, la même phrase ouvre un portefeuille totalement différent.",
    long: "Si une phrase saisie affiche un portefeuille vide, une passphrase peut cacher le vrai portefeuille. Chercher un mot ou une courte phrase notés à part, dans un carnet, un fichier ou un gestionnaire de mots de passe.",
    see: ["seed"],
  },
  {
    id: "multisig",
    term: "Multisignature",
    short: "Portefeuille qui exige plusieurs clés pour dépenser (par exemple deux sur trois).",
    long: "Une seule phrase ou un seul boîtier ne suffit alors pas. Les adresses Bitcoin multisignature commencent souvent par 3 ou bc1q (longues).",
    see: ["seed", "cle-privee"],
  },
  {
    id: "evm",
    term: "EVM",
    short:
      "Machine virtuelle d'Ethereum : l'« ordinateur partagé » qui exécute les contrats. Les réseaux compatibles EVM partagent les mêmes adresses 0x….",
    see: ["reseau-evm", "contrat"],
  },
  {
    id: "gwei",
    term: "Gwei",
    short: "Petite unité de l'ether, utilisée pour le prix du gas : 1 gwei = 0,000000001 ETH.",
    see: ["gas", "eth"],
  },
  {
    id: "burn",
    term: "Brûler (burn)",
    short: "Détruire définitivement des jetons en les envoyant à une adresse inutilisable ou par une règle du réseau.",
    long: "Sur Ethereum, depuis 2021 (EIP-1559), la part « frais de base » de chaque transaction est brûlée. Un émetteur de jeton peut aussi brûler des jetons, par exemple après un gel.",
    see: ["gas"],
  },
  {
    id: "ico",
    term: "ICO",
    short:
      "Levée de fonds en cryptomonnaies : les investisseurs envoient des BTC ou des ETH contre de nouveaux jetons.",
    long: "Ethereum a été financé ainsi en 2014. Beaucoup d'ICO ont été des escroqueries (projet fictif, fondateurs disparus avec les fonds).",
    see: ["jeton"],
  },
  {
    id: "nft",
    term: "NFT",
    short:
      "Jeton non fongible : certificat de propriété unique sur la blockchain, qui renvoie à une œuvre, un objet de jeu ou un bien.",
    long: "Il est créé par un contrat (norme ERC-721 sur Ethereum). Les NFT servent parfois à blanchir : achat avec de l'argent sale, revente, ventes fictives entre complices pour gonfler le prix.",
    see: ["jeton", "contrat"],
  },
  {
    id: "dapp",
    term: "DApp",
    short:
      "Application décentralisée : un site dont la logique tourne dans des contrats sur la blockchain (échange, prêt, jeu…).",
    see: ["contrat", "defi"],
  },
  {
    id: "psan",
    term: "PSAN",
    short:
      "Prestataire de services sur actifs numériques : plateforme enregistrée auprès de l'AMF, régime français en place jusqu'au 30 juin 2026.",
    long: "Depuis le 1er juillet 2026, fin de la période transitoire, seuls les prestataires agréés au titre du règlement MiCA (PSCA, ou CASP en anglais) peuvent servir des clients en France. Le mot PSAN reste courant dans les procédures plus anciennes. Un PSAN comme un PSCA doit identifier ses clients et répondre aux réquisitions.",
    see: ["casp", "mica", "amf", "kyc"],
    sources: ["cmf-psca", "amf-listes-blanches"],
  },
  {
    id: "mica",
    term: "MiCA",
    short:
      "Règlement européen sur les marchés de crypto-actifs, applicable depuis le 30 décembre 2024 : agrément unique des plateformes dans l'Union.",
    long: "Une plateforme agréée dans un pays de l'Union peut servir des clients dans tous les autres (« passeport européen »). En France, l'AMF délivre l'agrément et tient la liste blanche des prestataires autorisés.",
    see: ["casp", "psan", "amf"],
    sources: ["mica"],
  },
  {
    id: "kyc",
    term: "KYC",
    short:
      "« Know your customer » : vérification de l'identité des clients par une plateforme (pièce d'identité, selfie, justificatif).",
    long: "Ce sont ces données que l'on obtient par réquisition. Attention aux prête-noms et aux usurpations d'identité.",
    see: ["psan", "requisition"],
  },
  {
    id: "agrasc",
    term: "Agrasc",
    short:
      "Agence de gestion et de recouvrement des avoirs saisis et confisqués : elle reçoit, gère, vend ou restitue les cryptos saisies.",
    long: "À contacter avant toute saisie (crypto.agrasc@agrasc.gouv.fr) : elle fournit une adresse de réception par actif et par réseau, et conseille enquêteurs et magistrats.",
    see: ["gel"],
    sources: ["agrasc", "cpp-706-164"],
  },
  {
    id: "tracfin",
    term: "TRACFIN",
    short:
      "Cellule française de renseignement financier : elle reçoit les déclarations de soupçon, y compris des plateformes crypto.",
    long: "Service du ministère de l'économie. Il ne reçoit pas les signalements des particuliers ; une cellule cyber analyse les flux sur la blockchain.",
    sources: ["tracfin"],
  },
  ...EXTRA_TERMS,
];

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(GLOSSARY.map((g) => [g.id, g]));

/**
 * Libellé d'un terme cité sans texte ([[id]]) au fil d'une phrase : l'intitulé sans sa précision entre
 * parenthèses, avec une minuscule initiale sauf pour les noms propres et sigles (CoinJoin, USDT…).
 */
export function termLabel(id: string): string {
  const t = GLOSSARY_BY_ID[id]?.term.replace(/\s*\([^)]*\)$/, "") ?? "";
  const first = t.split(" ")[0];
  return first.length > 1 && first.slice(1) === first.slice(1).toLowerCase()
    ? t.charAt(0).toLowerCase() + t.slice(1)
    : t;
}
