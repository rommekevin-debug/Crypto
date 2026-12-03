/**
 * Cours « Les cryptomonnaies pour l'enquêteur », pour un lecteur qui part de zéro.
 * Contenu en données pour être vérifié par les tests (termes du lexique existants, réponses de quiz valides).
 *
 * Syntaxe des textes :
 *  - [[id]] ou [[id|texte]] : terme du lexique (bulle d'explication) ;
 *  - <</chemin|texte>> : lien vers une page du site ;
 *  - **gras**.
 */

export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "note"; tone: "retenir" | "terrain" | "attention"; text: string }
  | { type: "table"; head: string[]; rows: string[][] };

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Chapter {
  slug: string;
  title: string;
  minutes: number;
  summary: string;
  blocks: Block[];
  quiz: QuizQuestion[];
}

export const NOTE_TITLES = { retenir: "À retenir", terrain: "Sur le terrain", attention: "Attention" } as const;

export const COURSE: Chapter[] = [
  {
    slug: "cryptomonnaie",
    title: "Qu'est-ce qu'une cryptomonnaie ?",
    minutes: 5,
    summary: "Une monnaie numérique sans banque, dont tous les mouvements sont inscrits dans un registre public.",
    blocks: [
      {
        type: "p",
        text: "Une cryptomonnaie est une monnaie qui n'existe que sous forme numérique. Il n'y a ni pièce, ni billet, ni banque centrale, ni banque qui tient les comptes. À la place, des milliers d'ordinateurs dans le monde conservent chacun une copie d'un même registre : la [[blockchain]].",
      },
      {
        type: "p",
        text: "Ce registre dit, pour chaque [[adresse]], combien elle détient et d'où viennent ses fonds. Quand quelqu'un paie, une [[transaction]] est ajoutée au registre ; elle y reste pour toujours et tout le monde peut la lire.",
      },
      { type: "h", text: "Ce qui change par rapport à un compte bancaire" },
      {
        type: "table",
        head: ["", "Compte bancaire", "Cryptomonnaie"],
        rows: [
          ["Qui tient le compte ?", "La banque", "Personne : le registre est partagé"],
          ["Identité du titulaire", "Connue de la banque", "Inconnue : on ne voit qu'une adresse"],
          ["Qui voit les opérations ?", "La banque (réquisition)", "Tout le monde, en direct"],
          ["Annuler un virement", "Parfois possible", "Impossible"],
          ["Frontières", "Virements contrôlés", "Aucune : envoi mondial en minutes"],
        ],
      },
      {
        type: "p",
        text: "C'est le grand paradoxe pour l'enquêteur : **on voit tout l'argent, mais on ne sait pas à qui il appartient**. Le travail consiste à suivre les fonds jusqu'à un point où une identité est connue : le plus souvent une [[plateforme]] d'échange, qui a vérifié l'identité de ses clients.",
      },
      { type: "h", text: "La valeur" },
      {
        type: "p",
        text: "Le prix d'une cryptomonnaie varie à chaque instant, parfois de 10 % dans la journée. Un même nombre de bitcoins peut valoir 20 000 € une année et 80 000 € la suivante. Il faut donc toujours dater une [[valeur-euros|valeur en euros]] : Kryptoflux affiche une estimation au cours du jour de la transaction.",
      },
      {
        type: "p",
        text: "Certaines cryptomonnaies sont conçues pour garder une valeur fixe, en général 1 dollar : ce sont les [[stablecoin|stablecoins]], comme l'[[usdt|USDT]]. Ce sont aujourd'hui les plus utilisées dans les escroqueries.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Une cryptomonnaie, c'est un registre public : chaque paiement y est visible et définitif. L'anonymat n'est pas dans le registre, il est dans l'absence de nom derrière les adresses.",
      },
    ],
    quiz: [
      {
        q: "Qui peut lire les transactions Bitcoin d'une adresse ?",
        options: ["Seulement son propriétaire", "La banque centrale", "N'importe qui, avec un explorateur"],
        answer: 2,
        why: "La blockchain est publique : tout le monde peut la consulter, sans autorisation.",
      },
      {
        q: "La victime a payé par erreur : peut-on annuler la transaction ?",
        options: ["Oui, en contactant le réseau Bitcoin", "Non, une transaction confirmée est définitive", "Oui, sous 48 heures"],
        answer: 1,
        why: "Il n'existe aucune autorité pour annuler. Seul celui qui détient les fonds peut les renvoyer, ou un émetteur de stablecoin peut les geler.",
      },
      {
        q: "Où trouve-t-on le plus souvent l'identité d'un détenteur ?",
        options: ["Dans la blockchain", "Auprès d'une plateforme d'échange", "Dans le txid"],
        answer: 1,
        why: "Les plateformes vérifient l'identité de leurs clients (KYC) : la réquisition permet de l'obtenir.",
      },
    ],
  },
  {
    slug: "blockchain",
    title: "La blockchain, le registre public",
    minutes: 6,
    summary: "Blocs, confirmations, explorateurs : comment le registre est construit et comment le lire.",
    blocks: [
      {
        type: "p",
        text: "Les transactions sont regroupées par paquets appelés [[bloc|blocs]]. Chaque bloc est scellé et accroché au précédent, ce qui forme une chaîne : d'où le nom « blockchain ». Modifier un ancien bloc obligerait à refaire tous ceux qui suivent, ce qui est en pratique impossible.",
      },
      {
        type: "list",
        items: [
          "Bitcoin : un bloc toutes les 10 minutes environ.",
          "Litecoin : un bloc toutes les 2 min 30 environ.",
          "Ethereum : un bloc toutes les 12 secondes.",
          "Tron : un bloc toutes les 3 secondes.",
        ],
      },
      { type: "h", text: "Les confirmations" },
      {
        type: "p",
        text: "Une transaction envoyée mais pas encore dans un bloc est « en attente ». Une fois incluse, elle a une [[confirmation]] ; chaque nouveau bloc ajouté ensuite en ajoute une. Au-delà de quelques confirmations, la transaction est considérée comme définitive.",
      },
      { type: "h", text: "Le temps : toujours en UTC" },
      {
        type: "p",
        text: "La blockchain date chaque bloc en heure universelle ([[utc|UTC]]). En hiver, l'heure française est UTC + 1, en été UTC + 2. Une victime qui dit « j'ai payé à 15 h » en juillet cherche donc une transaction vers 13 h UTC.",
      },
      { type: "h", text: "Pseudonyme, pas anonyme" },
      {
        type: "p",
        text: "On ne voit pas de nom, mais chaque adresse garde tout son historique. Il suffit qu'une seule adresse soit rattachée à une personne (réquisition, saisie, déclaration, publication sur un réseau social) pour que tout son passé devienne lisible.",
      },
      { type: "h", text: "Les explorateurs" },
      {
        type: "p",
        text: "Un [[explorateur]] est un site qui affiche la blockchain de façon lisible : mempool.space pour Bitcoin, Blockscout ou Etherscan pour Ethereum, Tronscan pour Tron. Kryptoflux interroge ces sources pour vous, garde la trace de chaque consultation et met les résultats en forme.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Notez toujours les heures en UTC dans vos procès-verbaux, en précisant « UTC ». C'est l'heure qui fait foi sur la blockchain et chez les plateformes étrangères.",
      },
    ],
    quiz: [
      {
        q: "Une victime a payé à 21 h 30 (heure de Paris) le 15 janvier. Quelle heure chercher sur la blockchain ?",
        options: ["21 h 30 UTC", "20 h 30 UTC", "19 h 30 UTC"],
        answer: 1,
        why: "En hiver, Paris = UTC + 1 : on retire une heure.",
      },
      {
        q: "Que signifie « 0 confirmation » ?",
        options: ["La transaction a échoué", "La transaction n'est pas encore dans un bloc", "La transaction est annulée"],
        answer: 1,
        why: "Elle est en attente ; elle sera en général incluse dans un des prochains blocs.",
      },
      {
        q: "Pourquoi dit-on que la blockchain est « pseudonyme » ?",
        options: ["Les noms sont cachés mais déchiffrables", "On voit des adresses, pas des identités", "Les montants sont masqués"],
        answer: 1,
        why: "Les adresses sont visibles, mais rien n'indique à qui elles appartiennent.",
      },
    ],
  },
  {
    slug: "blockchains",
    title: "Les principales blockchains",
    minutes: 7,
    summary: "Bitcoin, Ethereum et ses réseaux compatibles, Tron, Litecoin, Monero : reconnaître chacune.",
    blocks: [
      {
        type: "p",
        text: "Il existe des milliers de cryptomonnaies, mais une poignée de blockchains concentre l'essentiel des affaires. Chacune a son format d'adresse : Kryptoflux le reconnaît seul quand vous collez une adresse.",
      },
      {
        type: "table",
        head: ["Blockchain", "Monnaie", "Adresses", "Ce qu'il faut savoir"],
        rows: [
          ["Bitcoin", "BTC", "1…, 3…, bc1q…, bc1p…", "La plus ancienne (2009). Rançongiciels, sextorsion, darknet."],
          ["Ethereum", "ETH", "0x + 40 caractères", "Héberge des jetons (USDT, USDC…) et des contrats."],
          ["Base, Arbitrum, Polygon", "ETH ou POL", "0x… (même format)", "Réseaux « compatibles Ethereum » : une même adresse peut exister sur chacun."],
          ["Tron", "TRX", "T + 33 caractères", "Frais très bas : réseau favori pour l'USDT des escroqueries."],
          ["Litecoin", "LTC", "L…, M…, ltc1…", "Proche de Bitcoin, plus rapide."],
          ["Monero", "XMR", "4… ou 8…, 95 caractères", "Conçue pour être intraçable : montants et adresses cachés."],
        ],
      },
      { type: "h", text: "Les réseaux compatibles Ethereum" },
      {
        type: "p",
        text: "Une adresse 0x… n'indique pas son réseau : la même suite de caractères peut avoir des fonds sur Ethereum, Base, Arbitrum, Polygon (et d'autres comme BNB Chain). Sur une fiche Ethereum, Kryptoflux propose de basculer vers les autres réseaux : vérifiez-les tous. Voir [[reseau-evm]].",
      },
      { type: "h", text: "Monero et les monnaies privées" },
      {
        type: "p",
        text: "Sur [[monero|Monero]], on ne voit ni l'expéditeur, ni le destinataire, ni le montant. On ne trace pas les fonds sur la blockchain : on travaille sur les points d'entrée et de sortie (plateforme où des euros ont été changés en Monero, ou l'inverse) et sur le matériel saisi (portefeuille, « clé de visualisation »).",
      },
      {
        type: "note",
        tone: "attention",
        text: "Une adresse Ethereum et une adresse Tron peuvent désigner la même personne, mais rien ne les relie sur la blockchain. Ne fusionnez jamais deux réseaux sans élément d'enquête.",
      },
    ],
    quiz: [
      {
        q: "Une adresse commence par « T » et compte 34 caractères. Quelle blockchain ?",
        options: ["Bitcoin", "Tron", "Ethereum"],
        answer: 1,
        why: "Les adresses Tron commencent par T et font 34 caractères.",
      },
      {
        q: "Vous avez une adresse 0x… sans aucune transaction sur Ethereum. Que faire ?",
        options: ["Conclure qu'elle est vide", "Vérifier aussi Base, Arbitrum, Polygon…", "Chercher sur Bitcoin"],
        answer: 1,
        why: "Le même format d'adresse sert sur tous les réseaux compatibles Ethereum.",
      },
      {
        q: "Les fonds sont passés en Monero. Quelle piste reste ouverte ?",
        options: ["Suivre les transactions Monero", "Les plateformes où l'on entre et sort de Monero", "Aucune"],
        answer: 1,
        why: "Monero cache les transactions ; les points de conversion restent des pistes.",
      },
    ],
  },
  {
    slug: "jetons",
    title: "Jetons et stablecoins (USDT, USDC)",
    minutes: 6,
    summary: "Des « monnaies dans la monnaie », émises par des sociétés qui peuvent les geler.",
    blocks: [
      {
        type: "p",
        text: "Sur Ethereum, Tron et les réseaux compatibles, n'importe qui peut créer un [[jeton]] grâce à un [[contrat]] (programme inscrit dans la blockchain). Le jeton circule d'adresse en adresse comme la monnaie principale, mais il est géré par son contrat.",
      },
      {
        type: "p",
        text: "Les plus importants sont les [[stablecoin|stablecoins]] : [[usdt|USDT]] (émis par Tether) et [[usdc|USDC]] (émis par Circle), qui valent environ 1 dollar. Ils existent sur plusieurs blockchains : USDT sur Tron ([[trc20|TRC-20]]) et sur Ethereum ([[erc20|ERC-20]]) sont les plus fréquents.",
      },
      { type: "h", text: "Le gel : une chance pour les victimes" },
      {
        type: "p",
        text: "Contrairement au bitcoin, l'USDT et l'USDC ont un émetteur qui peut **bloquer une adresse** : les jetons qui y sont ne peuvent plus bouger. Tether et Circle le font sur demande des autorités. Kryptoflux lit directement dans le contrat si une adresse est déjà gelée et signale quand des fonds sont encore présents : voir [[gel]].",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Si des USDT de la victime dorment encore sur une adresse, la demande de gel est urgente : ils peuvent partir à tout moment. La page <</requisition|Réquisition>> prépare un projet de demande.",
      },
      { type: "h", text: "Les frais" },
      {
        type: "p",
        text: "Pour envoyer un jeton, il faut payer des [[frais]] dans la monnaie du réseau (ETH sur Ethereum, TRX sur Tron). Une adresse qui reçoit un petit montant de TRX juste avant de vider ses USDT a souvent été « rechargée » par quelqu'un : c'est une piste.",
      },
      {
        type: "note",
        tone: "attention",
        text: "N'importe qui peut créer un faux jeton nommé « USDT ». Seul le contrat officiel compte : Kryptoflux ne valorise en euros que les contrats officiels.",
      },
    ],
    quiz: [
      {
        q: "Qui peut geler des USDT ?",
        options: ["La blockchain Tron", "Tether, l'émetteur", "N'importe quelle plateforme"],
        answer: 1,
        why: "Le contrat USDT contient une liste noire tenue par Tether.",
      },
      {
        q: "Peut-on faire geler des bitcoins sur une adresse personnelle ?",
        options: ["Oui, en écrivant au réseau Bitcoin", "Non, aucun émetteur ne contrôle le bitcoin", "Oui, via l'OFAC"],
        answer: 1,
        why: "Le bitcoin n'a pas d'émetteur ; on ne peut geler que des fonds déposés sur une plateforme.",
      },
      {
        q: "Un jeton s'appelle « USDT » mais n'a pas le contrat officiel. C'est…",
        options: ["Un USDT normal", "Un faux jeton sans valeur", "Un USDT gelé"],
        answer: 1,
        why: "Le nom est libre ; seul le contrat officiel émis par Tether a de la valeur.",
      },
    ],
  },
  {
    slug: "portefeuilles",
    title: "Portefeuilles, clés et phrase de récupération",
    minutes: 8,
    summary: "Ce qu'est vraiment un portefeuille, ce qui donne accès aux fonds, et ce qu'il faut saisir.",
    blocks: [
      {
        type: "p",
        text: "Un [[portefeuille]] (wallet en anglais) ne contient pas d'argent : l'argent est dans la blockchain. Le portefeuille contient les **clés** qui permettent de dépenser les fonds de certaines adresses.",
      },
      {
        type: "list",
        items: [
          "**L'adresse** : publique, on la donne pour être payé (comme un RIB).",
          "**La clé privée** : secrète, elle signe les paiements. Qui l'a, a l'argent.",
          "**La phrase de récupération** (12 ou 24 mots anglais, ou « seed ») : elle permet de recréer toutes les clés d'un portefeuille sur n'importe quel appareil.",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Celui qui connaît la phrase de récupération contrôle les fonds, où qu'il soit dans le monde. Une phrase de 12 ou 24 mots trouvée sur un papier, dans des notes de téléphone ou une photo est un élément capital.",
      },
      { type: "h", text: "Une personne, beaucoup d'adresses" },
      {
        type: "p",
        text: "Un portefeuille moderne crée une nouvelle adresse à chaque réception (surtout sur Bitcoin). Une seule personne peut donc avoir des dizaines d'adresses, toutes issues de la même phrase.",
      },
      { type: "h", text: "Les deux grandes familles" },
      {
        type: "table",
        head: ["", "Portefeuille « hébergé »", "Portefeuille « personnel »"],
        rows: [
          ["Exemples", "Compte Binance, Coinbase, Kraken…", "Trust Wallet, MetaMask, Exodus, Ledger, Trezor…"],
          ["Qui a les clés ?", "La plateforme", "L'utilisateur seul"],
          ["Identité", "Vérifiée (pièce d'identité)", "Aucune"],
          ["Réquisition", "Possible et efficace", "Inutile : personne à requérir"],
          ["Gel", "Par la plateforme", "Impossible (sauf USDT/USDC par l'émetteur)"],
        ],
      },
      { type: "h", text: "Chaud ou froid" },
      {
        type: "p",
        text: "Un portefeuille « chaud » est une application connectée (téléphone, extension de navigateur). Un portefeuille « froid » garde les clés hors ligne, souvent sur une clé USB spéciale (Ledger, Trezor). Lors d'une perquisition, ces petits objets ressemblent à des clés USB ordinaires.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "En perquisition, cherchez : applications de portefeuille sur les téléphones, extensions de navigateur, clés matérielles, papiers ou plaques métalliques avec 12 ou 24 mots, gestionnaires de mots de passe. Ne transférez jamais de fonds sans protocole validé et sans un portefeuille de saisie de l'État : rapprochez-vous de votre référent et de l'AGRASC.",
      },
    ],
    quiz: [
      {
        q: "Où se trouve réellement l'argent d'un portefeuille ?",
        options: ["Dans le téléphone", "Dans la blockchain", "Sur la clé Ledger"],
        answer: 1,
        why: "Le portefeuille ne garde que les clés ; les fonds sont inscrits dans la blockchain.",
      },
      {
        q: "Vous trouvez une feuille avec 24 mots anglais. C'est probablement…",
        options: ["Un mot de passe de messagerie", "Une phrase de récupération de portefeuille", "Une adresse Bitcoin"],
        answer: 1,
        why: "12 ou 24 mots anglais : format standard d'une phrase de récupération. Elle donne accès aux fonds.",
      },
      {
        q: "Les fonds sont sur un portefeuille MetaMask. Qui requérir ?",
        options: ["MetaMask", "Personne : c'est un portefeuille personnel", "Ethereum"],
        answer: 1,
        why: "L'éditeur du logiciel n'a ni les clés ni l'identité ; il faut suivre les fonds jusqu'à une plateforme.",
      },
    ],
  },
  {
    slug: "transactions",
    title: "Lire une transaction",
    minutes: 8,
    summary: "Txid, expéditeur, destinataire, montant, frais : décoder ce que montre la fiche.",
    blocks: [
      {
        type: "p",
        text: "Chaque [[transaction]] a un identifiant unique, le [[txid]] (64 caractères, parfois précédés de 0x). C'est la référence à citer dans un procès-verbal et dans une réquisition, avec la date UTC et le montant.",
      },
      { type: "h", text: "Modèle « comptes » : Ethereum, Tron" },
      {
        type: "p",
        text: "C'est simple : une adresse « de » envoie un montant à une adresse « vers ». Un transfert de jeton (USDT) apparaît comme un mouvement du contrat du jeton.",
      },
      { type: "h", text: "Modèle « pièces » : Bitcoin, Litecoin" },
      {
        type: "p",
        text: "Une transaction Bitcoin consomme des [[entrees-sorties|entrées]] (des fonds reçus auparavant) et crée des sorties. Comme on ne peut pas couper une pièce, l'excédent revient à l'expéditeur : c'est la [[monnaie-rendue|monnaie rendue]], souvent vers une nouvelle adresse lui appartenant.",
      },
      {
        type: "p",
        text: "Exemple : l'escroc a 0,5 BTC et en envoie 0,1. La transaction aura une sortie de 0,1 BTC vers le destinataire et une sortie d'environ 0,4 BTC (moins les frais) vers une adresse de l'escroc.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Quand plusieurs adresses apparaissent en entrée d'une même transaction Bitcoin, elles appartiennent très probablement au même portefeuille ([[entree-commune|entrée commune]]). C'est une présomption forte, pas une certitude (exception : le [[coinjoin]]).",
      },
      { type: "h", text: "Dans Kryptoflux" },
      {
        type: "list",
        items: [
          "Collez un txid dans la <</recherche|recherche>> : la transaction s'ouvre, quel que soit le réseau.",
          "Sur la fiche d'une adresse, la liste montre chaque transaction entrante (vert) ou sortante, avec sa date UTC, son montant et une valeur estimée en euros.",
          "« ＋ Graphe » ajoute le flux au schéma du dossier.",
        ],
      },
    ],
    quiz: [
      {
        q: "Quel élément identifie de façon unique une transaction ?",
        options: ["L'adresse de l'expéditeur", "Le txid", "Le montant et la date"],
        answer: 1,
        why: "Le txid est unique ; plusieurs transactions peuvent avoir mêmes montant et date.",
      },
      {
        q: "Une transaction Bitcoin a deux sorties : 0,1 BTC et 0,39 BTC. La seconde est probablement…",
        options: ["Un second destinataire certain", "La monnaie rendue à l'expéditeur", "Les frais"],
        answer: 1,
        why: "Souvent, une des sorties est la monnaie rendue. À confirmer avec les autres indices.",
      },
      {
        q: "Trois adresses sont en entrée d'une même transaction Bitcoin. On peut supposer…",
        options: ["Trois victimes différentes", "Un même portefeuille", "Une erreur du réseau"],
        answer: 1,
        why: "Pour signer, il faut les clés des trois adresses : en général, un seul détenteur.",
      },
    ],
  },
  {
    slug: "tracage",
    title: "Suivre l'argent : la méthode",
    minutes: 10,
    summary: "Du versement de la victime jusqu'à une plateforme, saut par saut, en qualifiant chaque lien.",
    blocks: [
      {
        type: "list",
        ordered: true,
        items: [
          "**Partir d'un fait certain** : l'adresse donnée par la victime et sa transaction (relevé de la plateforme de la victime, capture d'écran avec txid).",
          "**Ouvrir un <</dossiers|dossier>>** avec le numéro de procédure : chaque consultation y est tracée.",
          "**Retrouver le versement** sur la fiche de l'adresse (filtres par date et montant).",
          "**Suivre la sortie** : que deviennent les fonds ? Ouvrez l'adresse « vers » des transactions sortantes, et ajoutez chaque flux au <</graphe|graphe>>.",
          "**Recommencer** jusqu'à une étiquette « plateforme », un point de rupture ou des fonds immobiles.",
          "**Qualifier** chaque flux : établi, probable ou hypothèse.",
          "**Exporter** le dossier et préparer la <</requisition|réquisition>>.",
        ],
      },
      { type: "h", text: "Reconnaître les fonds de la victime" },
      {
        type: "p",
        text: "Sur une adresse qui reçoit beaucoup, les fonds se mélangent. On s'appuie sur : les montants (un versement de 1 000 USDT suivi d'une sortie de 999 USDT), la chronologie (sortie quelques minutes après l'arrivée), et la répétition (même schéma pour plusieurs victimes).",
      },
      { type: "h", text: "Les degrés de certitude" },
      {
        type: "table",
        head: ["Niveau", "Quand l'utiliser", "Exemple"],
        rows: [
          ["Établi", "Lu sur la blockchain, sans interprétation", "La transaction X envoie 500 USDT de A vers B"],
          ["Probable", "Déduction solide mais non prouvée", "La sortie de 499 USDT, 3 min après, correspond au versement"],
          ["Hypothèse", "Piste à vérifier", "Ces deux adresses appartiennent au même escroc"],
        ],
      },
      {
        type: "p",
        text: "Voir [[certitude]]. Ces niveaux apparaissent dans le rapport : ils protègent la procédure en distinguant ce qui est constaté de ce qui est déduit.",
      },
      { type: "h", text: "Les pièges classiques" },
      {
        type: "list",
        items: [
          "**Adresse sosie** : un escroc crée une adresse qui commence et finit comme une vraie ([[sosie]]). Comparez toujours l'adresse entière.",
          "**Explosion des pistes** : une adresse de plateforme a des millions de transactions. Arrêtez-vous à la plateforme : c'est elle qu'on requiert.",
          "**Poussière** : de minuscules montants envoyés à des milliers d'adresses (publicité, empoisonnement). Ignorez-les.",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Le but n'est pas de suivre chaque centime, mais d'atteindre le plus vite possible un point où une identité ou un gel est obtenable.",
      },
    ],
    quiz: [
      {
        q: "Vous atteignez une adresse étiquetée « Binance ». Que faire ?",
        options: ["Continuer à suivre les sorties de Binance", "Arrêter et préparer une réquisition à Binance", "Ignorer l'étiquette"],
        answer: 1,
        why: "Les fonds sont entrés sur la plateforme ; suivre ses sorties n'a plus de sens. Binance connaît le client.",
      },
      {
        q: "Une sortie de 999 USDT suit de 2 minutes une entrée de 1 000 USDT. Ce lien est…",
        options: ["Établi", "Probable", "Impossible"],
        answer: 1,
        why: "C'est une déduction solide (montant et délai), pas une lecture directe.",
      },
      {
        q: "Une adresse ressemble à celle de l'escroc (mêmes 4 premiers et 4 derniers caractères). Il s'agit…",
        options: ["De la même adresse", "Peut-être d'une adresse sosie", "D'une adresse de plateforme"],
        answer: 1,
        why: "Les adresses sosies imitent le début et la fin. Seule la comparaison complète fait foi.",
      },
    ],
  },
  {
    slug: "plateformes",
    title: "Plateformes d'échange et réquisitions",
    minutes: 8,
    summary: "Là où le traçage débouche sur une identité : ce qu'une plateforme sait et comment le demander.",
    blocks: [
      {
        type: "p",
        text: "Une [[plateforme]] d'échange (Binance, Coinbase, Kraken, OKX…) permet d'acheter et vendre des cryptomonnaies contre des euros. Pour cela, elle vérifie l'identité de ses clients (« KYC ») et relie leur compte à un compte bancaire.",
      },
      { type: "h", text: "Les adresses de dépôt" },
      {
        type: "p",
        text: "Chaque client reçoit une [[adresse-depot|adresse de dépôt]] personnelle. Quand les fonds arrivent dessus, la plateforme sait à quel client ils sont crédités, puis les regroupe dans ses grands portefeuilles. C'est l'adresse de dépôt et le txid qu'il faut indiquer dans la réquisition.",
      },
      { type: "h", text: "Ce qu'on peut obtenir" },
      {
        type: "list",
        items: [
          "Identité, pièce d'identité et selfie fournis à l'ouverture.",
          "Adresse, téléphone, courriel.",
          "Adresses IP de connexion (et appareils).",
          "Comptes bancaires et cartes liés : la piste revient dans le système bancaire.",
          "Historique des dépôts et retraits, y compris les adresses de retrait : la suite du parcours.",
          "Solde, et souvent un gel conservatoire du compte.",
        ],
      },
      { type: "h", text: "En France et en Europe" },
      {
        type: "p",
        text: "Les plateformes qui servent des clients français doivent être enregistrées ou agréées auprès de l'AMF (anciennement « PSAN », désormais prestataires agréés au titre du règlement européen MiCA). Les registres sont publics sur le site de l'AMF. Les grandes plateformes étrangères disposent en général d'un portail dédié aux forces de l'ordre : voir l'<</requisition#annuaire|annuaire>>.",
      },
      { type: "h", text: "Plateformes « décentralisées »" },
      {
        type: "p",
        text: "Une plateforme décentralisée (Uniswap, PancakeSwap…) n'est qu'un programme sur la blockchain : pas de société qui tient les comptes, pas d'identité. Les fonds y changent de jeton, et le traçage continue de l'autre côté (voir le chapitre suivant).",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Une réquisition efficace contient : l'adresse complète, le réseau, chaque txid avec sa date UTC et son montant. Kryptoflux pré-remplit tout cela à partir du dossier : <</requisition|Préparer une réquisition>>.",
      },
    ],
    quiz: [
      {
        q: "Qu'indiquer en priorité dans une réquisition à une plateforme ?",
        options: ["Le nom de la victime seulement", "Adresse de dépôt, réseau, txid, date UTC, montant", "Le cours du bitcoin"],
        answer: 1,
        why: "Ce sont les éléments qui permettent à la plateforme de retrouver le compte crédité.",
      },
      {
        q: "Les fonds passent par Uniswap. Peut-on requérir Uniswap pour l'identité ?",
        options: ["Oui, comme Binance", "Non, c'est un programme sans comptes clients", "Seulement en anglais"],
        answer: 1,
        why: "Un échange décentralisé ne détient ni identité ni fonds ; on suit la transaction de l'autre côté.",
      },
      {
        q: "Les retraits listés par la plateforme servent à…",
        options: ["Rien", "Poursuivre le traçage vers les adresses suivantes", "Calculer les frais"],
        answer: 1,
        why: "Les adresses de retrait sont la suite du parcours des fonds.",
      },
    ],
  },
  {
    slug: "obstacles",
    title: "Les obstacles : mélangeurs, ponts, échanges",
    minutes: 8,
    summary: "Les techniques qui cassent la piste, et comment les reconnaître.",
    blocks: [
      {
        type: "table",
        head: ["Technique", "Principe", "Ce qu'on peut faire"],
        rows: [
          ["[[melangeur|Mélangeur]] (Tornado Cash, etc.)", "Des fonds de nombreuses personnes sont mis en commun puis redistribués", "Noter l'entrée, chercher des sorties de mêmes montants et dates : hypothèse seulement"],
          ["[[coinjoin|CoinJoin]] (Bitcoin)", "Plusieurs utilisateurs font une transaction commune à montants égaux", "Même approche ; ne pas appliquer la règle de l'entrée commune"],
          ["Pont (« bridge »)", "Les fonds quittent une blockchain et réapparaissent sur une autre", "Retrouver la transaction d'arrivée sur l'autre réseau (même montant, quelques minutes après)"],
          ["Échange décentralisé (swap)", "Un jeton est échangé contre un autre (USDT → ETH)", "Le txid montre ce qui entre et ce qui sort : la piste continue"],
          ["Service d'échange instantané", "Société qui échange sans compte (parfois sans KYC)", "Réquisition possible si la société est identifiée"],
          ["Chaîne de « peel »", "Une grosse somme est écrémée petit à petit sur des dizaines de sauts", "Suivre la grosse sortie (la monnaie rendue) à chaque saut"],
          ["Conversion en Monero", "Les fonds deviennent invisibles", "Travailler sur la plateforme de conversion"],
        ],
      },
      {
        type: "p",
        text: "Kryptoflux signale les adresses que les listes publiques attribuent à un mélangeur ou à un service connu. Un passage par un mélangeur n'est pas une fin d'enquête : il doit être noté, car il caractérise souvent une volonté de dissimulation (blanchiment).",
      },
      {
        type: "note",
        tone: "attention",
        text: "Tout lien « de l'autre côté » d'un mélangeur ou d'un pont reste une hypothèse tant qu'un élément extérieur (réquisition, saisie) ne le confirme pas. Indiquez-le comme tel dans le graphe.",
      },
    ],
    quiz: [
      {
        q: "Des fonds entrent dans un mélangeur. Le lien avec une sortie de même montant est…",
        options: ["Établi", "Une hypothèse", "Impossible à envisager"],
        answer: 1,
        why: "Le mélangeur casse le lien direct ; un rapprochement reste une hypothèse à confirmer.",
      },
      {
        q: "Un pont fait passer des USDT d'Ethereum vers Tron. Où chercher la suite ?",
        options: ["Sur Tron, une arrivée de montant proche quelques minutes après", "Nulle part", "Sur Bitcoin"],
        answer: 0,
        why: "Les fonds réapparaissent sur la blockchain d'arrivée, souvent peu après.",
      },
      {
        q: "Dans un CoinJoin, la règle de l'« entrée commune » est…",
        options: ["Fiable", "Inapplicable : les entrées appartiennent à plusieurs personnes", "Obligatoire"],
        answer: 1,
        why: "Le CoinJoin est justement conçu pour tromper cette règle.",
      },
    ],
  },
  {
    slug: "arnaques",
    title: "Les escroqueries les plus courantes",
    minutes: 8,
    summary: "Reconnaître le scénario aide à savoir où chercher les fonds.",
    blocks: [
      {
        type: "list",
        items: [
          "**Faux placement** (souvent après une rencontre en ligne) : la victime voit des gains fictifs sur un faux site, puis paie des « frais » pour retirer. Fonds en USDT sur Tron, très souvent, vers une plateforme asiatique.",
          "**Faux conseiller / faux support** : un prétendu conseiller de plateforme ou de banque fait transférer les fonds vers une adresse « sécurisée ».",
          "**Empoisonnement d'adresse** : l'escroc envoie un montant nul depuis une adresse [[sosie]] ; la victime la recopie dans son historique lors du paiement suivant.",
          "**Autorisation malveillante (« drainer »)** : la victime signe sur un faux site une autorisation qui permet de vider ses jetons. Le txid montre une fonction « approve » ou « transferFrom ».",
          "**Rançongiciel et sextorsion** : paiement demandé en bitcoins vers une adresse donnée dans le message. Une même adresse peut servir à des centaines de victimes : recherchez-la.",
          "**Achat via distributeur ou coupon** : la victime achète des cryptomonnaies en espèces ou en coupon, puis les envoie : le point d'achat peut avoir des traces (vidéo, ticket).",
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "Demandez toujours à la victime : capture du paiement, adresse destinataire copiée (pas recopiée), date et heure, plateforme utilisée pour acheter. Sa propre plateforme peut fournir le txid exact.",
      },
    ],
    quiz: [
      {
        q: "La victime a payé à une adresse retrouvée dans son historique, presque identique à la bonne. Il s'agit sans doute…",
        options: ["D'un empoisonnement d'adresse", "D'un mélangeur", "D'un gel"],
        answer: 0,
        why: "L'escroc a glissé une adresse sosie dans l'historique pour qu'elle soit recopiée.",
      },
      {
        q: "Dans un faux placement, quel actif et quel réseau rencontre-t-on le plus souvent ?",
        options: ["Bitcoin sur Litecoin", "USDT sur Tron", "Monero"],
        answer: 1,
        why: "L'USDT sur Tron est rapide et peu coûteux : c'est le standard de ces fraudes.",
      },
      {
        q: "Pourquoi rechercher l'adresse d'une sextorsion sur Internet ?",
        options: ["Elle est souvent réutilisée pour de nombreuses victimes", "Pour la geler", "Ce n'est pas utile"],
        answer: 0,
        why: "Les campagnes de masse réutilisent les adresses ; d'autres plaintes peuvent exister.",
      },
    ],
  },
  {
    slug: "outils",
    title: "Les outils à disposition",
    minutes: 6,
    summary: "Ce que fait Kryptoflux, et les autres ressources : explorateurs, listes, services spécialisés.",
    blocks: [
      { type: "h", text: "Kryptoflux" },
      {
        type: "list",
        items: [
          "<</recherche|Recherche>> d'une adresse ou d'un txid, avec détection automatique du réseau.",
          "Fiche d'adresse : solde, valeur en euros, transactions, [[etiquette|étiquettes]] publiques, sanctions [[ofac|OFAC]], gel USDT/USDC.",
          "<</dossiers|Dossiers>> : journal de chaque consultation avec la [[reponse-brute|réponse brute]] et son empreinte, export du dossier, CSV et rapport PDF.",
          "<</graphe|Graphe>> des flux avec niveaux de certitude.",
          "<</requisition|Réquisition>> pré-remplie et annuaire des canaux officiels.",
        ],
      },
      { type: "h", text: "Les explorateurs publics" },
      {
        type: "p",
        text: "mempool.space (Bitcoin), litecoinspace.org (Litecoin), Blockscout et Etherscan (Ethereum et réseaux compatibles), Tronscan (Tron). Chaque fiche Kryptoflux renvoie vers l'explorateur pour vérification croisée.",
      },
      { type: "h", text: "Les listes publiques" },
      {
        type: "p",
        text: "Liste des sanctions du Trésor américain (OFAC), étiquettes communautaires d'adresses de plateformes et de services. Elles sont incomplètes et parfois fausses : une étiquette est une piste, jamais une preuve.",
      },
      { type: "h", text: "Les outils professionnels et les services spécialisés" },
      {
        type: "p",
        text: "Des logiciels commerciaux d'analyse de blockchain (Chainalysis, TRM Labs, Elliptic, Crystal…) disposent de bases d'attribution bien plus larges et de traçage automatique. Ils sont en général accessibles via les unités spécialisées : référent cyber de votre groupement, antennes et services du commandement du ministère de l'Intérieur dans le cyberespace (ComCyber-MI). En cas de saisie d'actifs, l'AGRASC accompagne la gestion des cryptoactifs saisis.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Kryptoflux sert à démarrer vite et à documenter proprement. Pour une affaire complexe (mélangeurs, centaines de sauts), sollicitez un service spécialisé avec votre dossier exporté.",
      },
    ],
    quiz: [
      {
        q: "Une étiquette publique dit « Binance ». Avant de requérir, il faut…",
        options: ["La considérer comme prouvée", "La vérifier : c'est une piste", "L'ignorer"],
        answer: 1,
        why: "Les listes publiques peuvent se tromper ; la réponse de la plateforme confirmera.",
      },
      {
        q: "Une affaire implique un mélangeur et 200 sauts. Que faire ?",
        options: ["Tout suivre à la main", "Solliciter un service spécialisé avec le dossier exporté", "Classer l'affaire"],
        answer: 1,
        why: "Les outils professionnels et l'expertise des unités spécialisées sont faits pour cela.",
      },
    ],
  },
  {
    slug: "bonnes-pratiques",
    title: "Bonnes pratiques de l'enquêteur",
    minutes: 5,
    summary: "Les réflexes qui évitent les erreurs et rendent le travail opposable.",
    blocks: [
      {
        type: "list",
        items: [
          "**Copier-coller**, jamais recopier : un seul caractère faux désigne une autre adresse. Kryptoflux vérifie la [[somme-controle|somme de contrôle]] quand elle existe.",
          "**Comparer l'adresse entière** (pas seulement le début et la fin).",
          "**Tout dater en UTC** et citer le txid.",
          "**Distinguer constaté et déduit** (établi / probable / hypothèse).",
          "**Ne jamais envoyer de fonds** vers une adresse suspecte, même un centime « pour tester » : c'est une interaction visible par l'escroc.",
          "**Exporter régulièrement le dossier** : il n'est enregistré que dans l'appareil.",
          "**Agir vite** : des USDT encore présents peuvent être gelés, mais ils peuvent partir dans l'heure.",
        ],
      },
      { type: "h", text: "La valeur probante" },
      {
        type: "p",
        text: "Chaque consultation de Kryptoflux est signée par le serveur et conserve la réponse brute de la source, avec son empreinte [[sha256|SHA-256]]. On peut ainsi démontrer ce que la source affichait, et quand. Le rapport PDF rappelle que les attributions sont indicatives et doivent être confirmées par réquisition.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "La blockchain ne ment pas, mais son interprétation peut se tromper. Écrire ce qu'on voit, puis ce qu'on en déduit, et avec quel degré de certitude.",
      },
    ],
    quiz: [
      {
        q: "Pour vérifier qu'une adresse est active, peut-on lui envoyer un centime ?",
        options: ["Oui, c'est sans risque", "Non : c'est une interaction visible qui peut alerter le suspect", "Oui, si c'est de l'USDT"],
        answer: 1,
        why: "Toute transaction est publique ; le suspect la verra et pourra déplacer ses fonds.",
      },
      {
        q: "Où est enregistré un dossier Kryptoflux ?",
        options: ["Sur un serveur de la gendarmerie", "Uniquement dans l'appareil : il faut l'exporter", "Dans la blockchain"],
        answer: 1,
        why: "Le dossier est local ; l'export en fichier sert de sauvegarde et de pièce jointe.",
      },
    ],
  },
];

export const COURSE_BY_SLUG: Record<string, Chapter> = Object.fromEntries(COURSE.map((c) => [c.slug, c]));

export type Inline = { t: "text"; v: string } | { t: "bold"; v: string } | { t: "term"; id: string; v: string } | { t: "link"; href: string; v: string };

/** Découpe un texte du cours en morceaux : texte, gras, terme du lexique, lien interne. */
export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|<<(\/[^|>]*)\|([^>]+)>>|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    if (m.index > last) out.push({ t: "text", v: s.slice(last, m.index) });
    if (m[1]) out.push({ t: "term", id: m[1], v: m[2] ?? "" });
    else if (m[3]) out.push({ t: "link", href: m[3], v: m[4] });
    else out.push({ t: "bold", v: m[5] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: "text", v: s.slice(last) });
  return out;
}

/** Tous les textes d'un chapitre (pour les tests). */
export function chapterTexts(c: Chapter): string[] {
  return c.blocks.flatMap((b) =>
    b.type === "list" ? b.items : b.type === "table" ? [...b.head, ...b.rows.flat()] : [b.text],
  );
}
