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
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: "blockchain",
    term: "Blockchain",
    short: "Registre public où toutes les transactions d'une cryptomonnaie sont inscrites, consultable par tous et non modifiable.",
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
    short: "Numéro unique d'une transaction (longue suite de chiffres et de lettres). Il permet de la retrouver sur n'importe quel explorateur.",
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
    short: "Confirmée : inscrite dans un bloc, définitive. Non confirmée : en attente, elle peut encore échouer ou être remplacée.",
  },
  {
    id: "utc",
    term: "UTC",
    short: "Temps universel. Toutes les heures du site sont en UTC : ajouter 1 h en hiver et 2 h en été pour l'heure de Paris.",
    example: "2026-07-14 10:00:00 UTC = 12 h 00 à Paris (heure d'été).",
  },
  {
    id: "explorateur",
    term: "Explorateur public",
    short: "Site web qui affiche le contenu d'une blockchain (ex. mempool.space, Blockscout, Tronscan). Sert à vérifier un résultat de façon indépendante.",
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
    short: "Entrant : l'adresse consultée a reçu des fonds. Sortant : elle en a envoyé. « Depuis » et « Vers » indiquent l'autre adresse.",
    see: ["contrepartie"],
  },
  {
    id: "contrepartie",
    term: "Contrepartie",
    short: "L'autre adresse d'une transaction : celle qui a envoyé (pour un entrant) ou celle qui a reçu (pour un sortant). La toucher ouvre sa fiche.",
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
    short: "Deuxième blockchain. Sa monnaie est l'ether (ETH). On y trouve aussi de nombreux jetons, dont l'USDT. Adresses en 0x…",
    see: ["jeton", "erc20"],
  },
  {
    id: "reseau-evm",
    term: "Réseaux compatibles Ethereum",
    short: "Base, Arbitrum et Polygon fonctionnent comme Ethereum : une même adresse 0x existe sur chacun, avec un solde et un historique différents.",
    long: "Si la victime a payé « sur Base » ou « sur Polygon » (indiqué dans son application ou son relevé de plateforme), choisissez ce réseau en haut de la fiche. En cas de doute, consultez chaque réseau : un historique vide signifie que l'adresse n'y a pas servi.",
  },
  {
    id: "ltc",
    term: "LTC (Litecoin)",
    short: "Cryptomonnaie proche du bitcoin, souvent utilisée pour ses frais faibles. Ses adresses commencent par L, M ou ltc1.",
  },
  {
    id: "valeur-euros",
    term: "Valeur en euros",
    short: "Estimation : montant × cours moyen en euros du jour (UTC) de la transaction, relevé sur la plateforme Kraken.",
    long: "Indicatif seulement : le cours varie pendant la journée et d'une plateforme à l'autre. Pour le préjudice, retenez les sommes réellement versées par la victime (relevés bancaires). Pour les dates de plus de deux ans, la moyenne de la semaine est utilisée (marquée « s »). Seuls les actifs natifs et les USDT / USDC officiels sont valorisés : un jeton qui imite leur nom n'a aucune valeur garantie.",
  },
  {
    id: "gel",
    term: "Gel de jetons stables",
    short: "Tether (USDT) et Circle (USDC) peuvent bloquer une adresse : ses jetons ne peuvent plus bouger. Ils le font sur demande d'une autorité.",
    long: "C'est la seule saisie possible directement « sur la blockchain », et elle doit être rapide : tant que l'adresse n'est pas bloquée, les fonds peuvent partir en quelques secondes. Bitcoin, Ether ou TRX ne peuvent pas être gelés de cette façon ; il faut alors viser la plateforme où ils arrivent.",
    see: ["usdt", "usdc", "requisition"],
  },
  {
    id: "monero",
    term: "Monero (XMR)",
    short: "Cryptomonnaie « confidentielle » : l'expéditeur, le destinataire et le montant sont masqués. On ne peut pas la suivre sur la blockchain.",
    long: "Ce qui reste exploitable : les points d'entrée et de sortie (achat ou vente de Monero sur une plateforme, conversion BTC/USDT ↔ XMR dans un service d'échange instantané), qui se suivent du côté Bitcoin, Ethereum ou Tron et se requièrent ; et, sur un portefeuille saisi, la « clé de visualisation » qui révèle les paiements reçus (exploitation technique spécialisée).",
    see: ["plateforme", "requisition", "melangeur"],
  },
  {
    id: "trx",
    term: "Tron (TRX)",
    short: "Blockchain très utilisée pour l'USDT, car les frais y sont faibles. Sa monnaie est le TRX. Adresses en T… (34 caractères).",
    long: "Beaucoup d'escroqueries (faux placements, arnaques sentimentales) font circuler l'USDT sur Tron. Pour envoyer de l'USDT, une adresse Tron doit d'abord détenir un peu de TRX pour payer les frais (« énergie »).",
    see: ["usdt", "trc20"],
  },
  {
    id: "jeton",
    term: "Jeton (token)",
    short: "Monnaie créée par un programme (contrat) sur une blockchain existante, comme l'USDT sur Ethereum ou sur Tron.",
    long: "Un même jeton peut exister sur plusieurs blockchains : l'USDT sur Ethereum (ERC-20) et l'USDT sur Tron (TRC-20) ne sont pas interchangeables directement. N'importe qui peut créer un jeton portant le nom « USDT » : seul le contrat officiel compte (le site n'affiche dans l'onglet USDT que le contrat officiel).",
    see: ["contrat", "usdt"],
  },
  {
    id: "usdt",
    term: "USDT (Tether)",
    short: "Jeton « stable » qui vaut environ 1 dollar. Très utilisé pour les transferts et les escroqueries. 1 USDT = 1 000 000 unités.",
    long: "La société Tether peut geler des USDT détenus par une adresse : une demande de gel peut être adressée à Tether dans le cadre d'une procédure.",
    see: ["stablecoin", "trc20", "erc20"],
  },
  { id: "usdc", term: "USDC", short: "Autre jeton « stable » (environ 1 dollar), émis par la société Circle, qui peut aussi geler des fonds." },
  { id: "stablecoin", term: "Stablecoin", short: "Jeton dont la valeur suit une monnaie classique, en général le dollar (USDT, USDC)." },
  { id: "erc20", term: "ERC-20", short: "Norme des jetons sur Ethereum. « USDT (ERC-20) » = l'USDT qui circule sur Ethereum." },
  { id: "trc20", term: "TRC-20", short: "Norme des jetons sur Tron. « USDT (TRC-20) » = l'USDT qui circule sur Tron." },
  {
    id: "contrat",
    term: "Contrat (smart contract)",
    short: "Programme installé sur la blockchain, qui a lui-même une adresse. Un jeton, une plateforme d'échange décentralisée ou un mélangeur sont des contrats.",
  },
  {
    id: "frais",
    term: "Frais",
    short: "Somme payée au réseau pour faire passer une transaction. Elle est déduite de l'envoyeur.",
  },
  {
    id: "entrees-sorties",
    term: "Entrées et sorties (Bitcoin)",
    short: "Une transaction Bitcoin prend des fonds de plusieurs adresses (entrées) et les répartit vers plusieurs adresses (sorties). Le site les montre toutes.",
    long: "Il n'y a pas de « de A vers B » unique : on lit « ces adresses ont payé, ces adresses ont reçu ». Une des sorties est souvent la « monnaie » rendue à l'envoyeur, sur une nouvelle adresse lui appartenant. Le montant affiché est la variation nette de l'adresse consultée.",
    see: ["entree-commune", "monnaie-rendue"],
  },
  {
    id: "monnaie-rendue",
    term: "Monnaie rendue (change)",
    short: "Sortie d'une transaction Bitcoin qui revient à l'envoyeur, comme la monnaie rendue en caisse. Elle appartient souvent à la même personne.",
  },
  {
    id: "entree-commune",
    term: "Heuristique des entrées communes",
    short: "Quand plusieurs adresses paient ensemble une même transaction Bitcoin, elles appartiennent probablement au même portefeuille. C'est un indice (Probable), pas une preuve.",
    long: "L'indice tombe en défaut pour les CoinJoin (plusieurs personnes paient ensemble volontairement) et pour certains services. Le site ne regroupe jamais automatiquement : il propose, l'enquêteur décide.",
    see: ["coinjoin"],
  },
  {
    id: "coinjoin",
    term: "CoinJoin",
    short: "Transaction Bitcoin où plusieurs personnes mélangent leurs fonds pour brouiller les pistes. Reconnaissable à de nombreuses sorties de même montant.",
    see: ["melangeur"],
  },
  {
    id: "melangeur",
    term: "Mélangeur (mixer)",
    short: "Service qui mélange les fonds de nombreux utilisateurs pour casser le lien entre l'origine et la destination (ex. Tornado Cash).",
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
    short: "Programme sur la blockchain qui échange un jeton contre un autre (Uniswap, SushiSwap, Curve…), sans société ni compte client.",
    long: "Un échange (« swap ») ne casse pas la piste : la transaction montre ce qui part et ce qui revient. Mais l'actif change (USDT devient ETH, par exemple) : il faut suivre le nouvel actif. Aucune réquisition d'identité n'est possible auprès d'un échange décentralisé.",
    see: ["point-rupture", "jeton"],
  },
  {
    id: "point-rupture",
    term: "Point de rupture",
    short: "Endroit où le lien entre fonds entrants et sortants se perd ou change de nature : mélangeur, CoinJoin, pont, échange de jetons.",
    long: "Au-delà d'un mélangeur, d'un CoinJoin ou d'un pont, tout rapprochement est au mieux une hypothèse. Après un échange décentralisé, la piste continue mais avec un autre actif. Notez ces passages : ils caractérisent souvent une volonté de dissimulation.",
    see: ["melangeur", "coinjoin", "pont", "echange-decentralise"],
  },
  {
    id: "plateforme",
    term: "Plateforme d'échange",
    short: "Entreprise qui échange des cryptomonnaies contre des euros (Binance, Coinbase, Kraken…). Elle connaît souvent l'identité de ses clients : c'est la cible des réquisitions.",
    long: "Quand les fonds arrivent sur une adresse de plateforme, la piste « blockchain » s'arrête : il faut requérir la plateforme (adresse de dépôt, txid, date et montant) pour obtenir le titulaire du compte.",
    see: ["adresse-depot", "requisition"],
  },
  {
    id: "adresse-depot",
    term: "Adresse de dépôt",
    short: "Adresse attribuée par une plateforme à un client précis pour qu'il y envoie des fonds. Elle désigne donc un compte client.",
  },
  {
    id: "requisition",
    term: "Réquisition",
    short: "Demande officielle d'informations (ici à une plateforme ou à un émetteur de jeton) qui permet de confirmer une attribution « Probable ».",
  },
  {
    id: "ofac",
    term: "OFAC / liste SDN",
    short: "Service du Trésor américain qui publie la liste des personnes et entités sanctionnées (liste SDN), avec certaines de leurs adresses crypto.",
    long: "Une inscription OFAC est une mesure américaine. Il faut vérifier aussi les mesures de gel européennes et françaises (registre national des gels de la DG Trésor).",
  },
  {
    id: "etiquette",
    term: "Étiquette",
    short: "Nom attribué à une adresse (ex. « Binance 14 », « Sanction OFAC »), avec sa source et son niveau de certitude.",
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
    short: "Schéma où chaque rond est une adresse et chaque flèche un transfert de fonds. Il se construit avec le bouton « Ajouter au graphe » des transactions.",
    long: "Trait plein : flux établi. Tirets : probable. Pointillés : hypothèse. Touchez une flèche pour modifier sa certitude ou ajouter une note ; touchez une adresse pour ouvrir sa fiche.",
  },
  {
    id: "sosie",
    term: "Adresse piège (empoisonnement d'adresse)",
    short: "Adresse fabriquée pour ressembler à une vraie (mêmes premiers et derniers caractères), qui envoie un montant infime pour piéger la victime au prochain copier-coller.",
    long: "Ces micro-transferts (0 ou 0,01 USDT…) n'ont souvent aucun lien avec l'affaire : ne pas les suivre sans raison. Le site signale les adresses « sosies » repérées dans une liste.",
  },
  {
    id: "somme-controle",
    term: "Somme de contrôle",
    short: "Code intégré à l'adresse qui permet de détecter une faute de frappe. Si elle est fausse, le site refuse l'adresse.",
  },
  {
    id: "sha256",
    term: "Empreinte SHA-256",
    short: "Code de 64 caractères calculé à partir d'un fichier : si un seul caractère du fichier change, l'empreinte change. Elle prouve qu'un fichier n'a pas été modifié.",
    example: "Notez l'empreinte de l'export dans le procès-verbal : elle permettra de vérifier plus tard que le fichier est intact.",
  },
  {
    id: "journal",
    term: "Journal (signé)",
    short: "Liste horodatée de toutes les consultations du dossier, chacune signée par le serveur : on peut prouver ce qui a été consulté, quand et auprès de quelle source.",
  },
  {
    id: "reponse-brute",
    term: "Réponse brute",
    short: "Réponse exacte de la source (en format JSON), conservée dans le dossier avec son empreinte, pour pouvoir vérifier le résultat plus tard.",
  },
  {
    id: "dossier",
    term: "Dossier",
    short: "Regroupe les adresses consultées, les étiquettes, le graphe, les notes et le journal d'une procédure. Enregistré dans cet appareil ; l'export en fichier sert de sauvegarde.",
  },
];

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(GLOSSARY.map((g) => [g.id, g]));
