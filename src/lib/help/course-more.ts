/**
 * Chapitres d'approfondissement (chiffrement, Bitcoin, Ethereum, DeFi, enquête, perquisition,
 * cadre juridique, saisie). Même syntaxe que course.ts.
 */
import type { Chapter } from "./course";

export const MORE_CHAPTERS: Chapter[] = [
  {
    slug: "chiffrement",
    title: "Le chiffrement : empreintes, clés et signatures",
    minutes: 8,
    summary:
      "Les trois outils mathématiques qui protègent une blockchain : l'empreinte, la paire de clés et la signature.",
    blocks: [
      {
        type: "p",
        text: "La cryptographie (d'où vient le mot « crypto ») regroupe les techniques mathématiques qui protègent une information. Une cryptomonnaie ne repose sur aucune autorité : ce sont ces techniques qui remplacent la banque. Elles garantissent trois choses :",
      },
      {
        type: "list",
        items: [
          "**Intégrité** : la donnée n'a pas été modifiée. Outil : l'empreinte, ou [[hachage]].",
          "**Authenticité** : elle vient bien de la bonne personne. Outil : la [[signature|signature numérique]].",
          "**Confidentialité** : seules les personnes autorisées peuvent la lire. Outil : le [[chiffrement-asymetrique|chiffrement asymétrique]].",
        ],
      },
      {
        type: "p",
        text: "Les deux premières sont au cœur des cryptomonnaies. La troisième, la confidentialité, n'y est presque pas utilisée : les transactions ne sont pas secrètes, elles sont publiques. Le mot « crypto » ne veut donc pas dire « caché ».",
      },
      { type: "h", text: "L'empreinte (hash)" },
      {
        type: "p",
        text: "Une fonction de hachage est un calcul qui transforme n'importe quelle donnée (un mot, un fichier, un bloc entier de transactions) en une courte suite de caractères, toujours de la même longueur : l'empreinte, ou « hash ». La plus utilisée, [[sha256|SHA-256]] (celle de Bitcoin), produit toujours 64 caractères, que l'entrée fasse trois lettres ou un film entier.",
      },
      {
        type: "p",
        text: "On peut la comparer à une empreinte digitale : elle identifie la donnée sans la contenir. Deux copies identiques d'un fichier ont exactement la même empreinte ; si une seule lettre change, l'empreinte n'a plus rien à voir. Et à partir de l'empreinte, impossible de reconstituer la donnée.",
      },
      {
        type: "table",
        head: ["Entrée", "Algorithme", "Sortie"],
        rows: [["Texte, fichier, image, bloc…", "SHA-256, SHA-512…", "Empreinte de taille fixe"]],
      },
      {
        type: "diagram",
        id: "hachage",
        caption: "Deux phrases qui ne diffèrent que par une majuscule donnent deux empreintes sans aucun rapport.",
      },
      {
        type: "cards",
        items: [
          { front: "Irréversible", back: "Impossible de retrouver la donnée d'origine à partir de l'empreinte." },
          {
            front: "Déterministe",
            back: "La même donnée donne toujours la même empreinte, sur n'importe quel ordinateur.",
          },
          {
            front: "Résistante aux collisions",
            back: "On ne sait pas trouver deux données différentes qui donnent la même empreinte.",
          },
          { front: "Sensible", back: "Changer un seul caractère change toute l'empreinte." },
        ],
      },
      {
        type: "p",
        text: "Les empreintes servent partout dans une blockchain : chaque bloc contient l'empreinte du bloc précédent, ce qui enchaîne les blocs et rend toute modification visible (voir <</cours/blockchain|le registre public>>) ; chaque transaction est désignée par son empreinte, le [[txid]] ; et le [[minage]] de Bitcoin consiste à chercher, par milliards d'essais, une empreinte d'une forme particulière.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Kryptoflux fait la même chose avec ses exports : l'empreinte SHA-256 de chaque fichier est inscrite au [[journal]]. Recalculez-la plus tard : si elle est identique, le fichier n'a pas été modifié. C'est un moyen simple de prouver qu'une pièce versée en procédure est intacte.",
      },
      { type: "h", text: "La paire de clés" },
      {
        type: "p",
        text: "Le chiffrement asymétrique utilise deux clés liées mathématiquement, créées ensemble : une [[cle-privee|clé privée]], gardée secrète, et une [[cle-publique|clé publique]], que l'on peut donner à tout le monde. Ce que l'une fait, seule l'autre peut le vérifier ou le défaire. Et l'on ne peut pas retrouver la clé privée à partir de la clé publique.",
      },
      {
        type: "p",
        text: "Une image aide : la clé publique est un cadenas ouvert que l'on distribue à tout le monde ; n'importe qui peut fermer une boîte avec, mais seul le propriétaire de la clé privée peut la rouvrir. À l'inverse, pour signer, le propriétaire appose un cachet que lui seul peut fabriquer (clé privée), mais que tout le monde peut reconnaître (clé publique).",
      },
      {
        type: "diagram",
        id: "asymetrique",
        caption:
          "En haut, on chiffre pour que seul le destinataire lise. En bas, on signe pour que tout le monde puisse vérifier l'auteur.",
      },
      {
        type: "table",
        head: ["Usage", "On utilise", "Résultat"],
        rows: [
          ["Chiffrer (confidentialité)", "La clé publique du destinataire", "Lui seul peut lire, avec sa clé privée"],
          ["Signer (authenticité)", "Sa propre clé privée", "Tout le monde peut vérifier, avec la clé publique"],
        ],
      },
      { type: "h", text: "Une clé privée, concrètement" },
      {
        type: "p",
        text: "Une clé privée n'est rien d'autre qu'un très grand nombre tiré au hasard : un nombre de 78 chiffres environ. Le nombre de clés possibles s'écrit lui-même avec 78 chiffres : il y en a tant que deux personnes n'en tirent jamais la même, et qu'il est impossible d'en deviner une en essayant. C'est toute la sécurité du système : ce nombre ne doit jamais sortir du portefeuille.",
      },
      {
        type: "p",
        text: "Comme un nombre de 78 chiffres est impossible à recopier sans erreur, les portefeuilles le présentent sous une forme plus pratique : la [[seed|phrase de récupération]] de 12 ou 24 mots courants, qui permet de recalculer toutes les clés du portefeuille. Le chapitre <</cours/cles-adresses|Des 12 mots aux adresses>> détaille ce mécanisme.",
      },
      { type: "h", text: "De la clé à l'adresse, et la signature" },
      {
        type: "p",
        text: "Le portefeuille calcule la clé publique à partir de la clé privée, puis l'adresse à partir de la clé publique (en la passant par des fonctions de hachage et en l'écrivant dans un format lisible). Chaque étape est à sens unique : connaître l'adresse ne permet pas de remonter à la clé privée. C'est pour cela qu'on peut publier son adresse sans risque.",
      },
      {
        type: "p",
        text: "Envoyer des bitcoins, c'est publier un message « telle adresse paie telle somme à telle autre », accompagné d'une signature fabriquée avec la clé privée. Les [[noeud|nœuds]] du réseau vérifient la signature avec la clé publique : elle prouve que le message a été autorisé par le détenteur de la clé, et qu'il n'a pas été modifié en route (changer le montant invaliderait la signature). Sans la clé privée, personne ne peut dépenser les fonds ; avec elle, n'importe qui le peut.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Les transactions ne sont pas chiffrées : elles sont **signées et publiques**. C'est pour cela qu'un enquêteur peut toutes les lire. Ce qui est secret, c'est la clé privée, et c'est elle qu'il faut trouver pour saisir des fonds.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Une signature prouve qu'une clé privée a été utilisée, pas qui la tenait. Pour l'imputer à une personne, il faut d'autres éléments : saisie du support, aveux, données d'une plateforme, conservation exclusive de la clé…",
      },
    ],
    quiz: [
      {
        q: "À partir d'une empreinte SHA-256, peut-on retrouver le texte d'origine ?",
        options: [
          "Oui, en inversant le calcul",
          "Non, le calcul ne marche que dans un sens",
          "Oui, en interrogeant la blockchain",
        ],
        answer: 1,
        why: "Le hachage est irréversible : c'est ce qui le rend utile pour prouver l'intégrité.",
      },
      {
        q: "Avec quelle clé signe-t-on un paiement ?",
        options: ["La clé publique", "La clé privée", "L'adresse"],
        answer: 1,
        why: "On signe avec la clé privée ; tout le monde vérifie avec la clé publique.",
      },
      {
        q: "On modifie une seule lettre d'un fichier. Son empreinte…",
        options: ["Reste la même", "Change un peu", "Change complètement"],
        answer: 2,
        why: "C'est la sensibilité du hachage : le moindre détail donne une empreinte sans rapport.",
      },
      {
        q: "Peut-on retrouver la clé privée à partir d'une adresse publiée sur un site ?",
        options: [
          "Oui, avec un logiciel spécialisé",
          "Non, chaque étape de calcul est à sens unique",
          "Oui, si l'adresse a déjà servi",
        ],
        answer: 1,
        why: "Clé privée → clé publique → adresse : chaque étape est à sens unique. On peut publier son adresse sans risque.",
      },
    ],
  },
  {
    slug: "bitcoin",
    title: "Bitcoin en détail : minage, halving et forks",
    minutes: 7,
    summary:
      "D'où vient Bitcoin, comment les mineurs ajoutent les blocs, pourquoi il n'y aura jamais plus de 21 millions de bitcoins, et ce qu'est un fork.",
    sources: [{ id: "livre-blanc-btc" }],
    blocks: [
      {
        type: "p",
        text: "Bitcoin est un « système de paiement électronique pair-à-pair » : il permet de payer en ligne, directement d'une personne à l'autre, sans passer par une banque. Il a été décrit en 2008 dans un court document, le livre blanc, signé Satoshi Nakamoto, un pseudonyme dont on ignore toujours qui se cache derrière.",
      },
      { type: "diagram", id: "frise-btc", caption: "Quelques dates qui reviennent souvent dans les dossiers." },
      {
        type: "note",
        tone: "terrain",
        text: "Silk Road (2011) a montré l'usage de Bitcoin sur les marchés du [[darknet]] ; Mt. Gox (2014), alors première plateforme mondiale, a perdu environ 850 000 BTC dans un piratage. Ces affaires ont fait naître l'analyse de la blockchain telle qu'on la pratique aujourd'hui.",
      },
      { type: "h", text: "La preuve de travail" },
      {
        type: "p",
        text: "Pour ajouter un bloc, les [[noeud|nœuds]] du réseau doivent se mettre d'accord : c'est le rôle de l'algorithme de consensus. Bitcoin utilise la [[pow|preuve de travail]] : le [[minage|mineur]] doit prouver qu'il a dépensé beaucoup de calcul.",
      },
      {
        type: "diagram",
        id: "minage",
        caption: "Le mineur fait varier le nonce jusqu'à obtenir une empreinte qui commence par assez de zéros.",
      },
      {
        type: "p",
        text: "Concrètement, le mineur calcule l'empreinte de son bloc candidat. Elle doit commencer par un certain nombre de zéros. Comme les transactions du bloc ne changent pas, il fait varier un nombre prévu pour cela, le [[nonce]], et recommence des milliards de fois par seconde. Le premier qui trouve diffuse son bloc ; les autres le vérifient en un instant et passent au suivant.",
      },
      {
        type: "p",
        text: "Si deux versions de la chaîne coexistent un moment, le réseau retient celle qui a demandé le plus de travail (la plus longue). C'est pourquoi on attend quelques [[confirmation|confirmations]] avant de considérer un paiement comme définitif.",
      },
      { type: "h", text: "La récompense et le halving" },
      {
        type: "p",
        text: "Le mineur gagnant se paie avec la première transaction du bloc, la [[transaction-coinbase|transaction coinbase]] : des bitcoins tout neufs, plus les frais des transactions incluses. C'est la seule façon dont des bitcoins sont créés, et la récompense diminue avec le temps : c'est le [[halving]].",
      },
      {
        type: "diagram",
        id: "halving",
        caption:
          "La récompense est divisée par deux tous les quatre ans environ : la création de bitcoins ralentit jusqu'au plafond.",
      },
      {
        type: "chiffres",
        items: [
          { value: "21 M", label: "bitcoins au maximum" },
          { value: "10 min", label: "entre deux blocs, en moyenne" },
          { value: "2 016", label: "blocs entre deux réglages de la difficulté (≈ 2 semaines)" },
          { value: "3,125", label: "BTC de récompense par bloc depuis avril 2024" },
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "Une transaction coinbase n'a pas d'expéditeur : ces bitcoins sortent du minage. Une adresse qui en reçoit appartient à un mineur ou à un groupement de mineurs. Le minage peut aussi servir à blanchir (matériel payé avec de l'argent sale), et une consommation électrique anormale peut révéler une ferme de minage.",
      },
      { type: "h", text: "Le cheminement d'une transaction" },
      {
        type: "diagram",
        id: "cheminement",
        caption:
          "De la signature à la confirmation : la transaction attend dans la mempool avant d'entrer dans un bloc.",
      },
      {
        type: "p",
        text: "Tant qu'elle est dans la [[mempool]], une transaction est visible sur les explorateurs mais « non confirmée ». Avec des frais trop bas, elle peut y rester longtemps, voire être abandonnée.",
      },
      { type: "h", text: "Repérer la monnaie rendue" },
      {
        type: "p",
        text: "Une transaction Bitcoin dépense des [[utxo|pièces]] entières et rend la monnaie (voir <</cours/transactions|Lire une transaction>>). Pour deviner quelle sortie est la [[monnaie-rendue|monnaie rendue]], donc reste à l'expéditeur, quatre indices :",
      },
      {
        type: "list",
        items: [
          "Une adresse **jamais utilisée** auparavant : les logiciels créent une adresse neuve pour la monnaie.",
          "Une adresse **identique** en entrée et en sortie.",
          "Un montant **rond** côté destinataire (0,05 BTC, ou l'équivalent de 1 000 €) et un montant quelconque côté monnaie.",
          "Le **même format** d'adresse qu'en entrée (bc1q… vers bc1q…), l'autre sortie ayant un format différent.",
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Ce sont des indices, pas des preuves : un lien fondé sur eux se qualifie de **probable**, jamais d'établi, tant qu'un autre élément ne le confirme pas.",
      },
      { type: "h", text: "Les forks" },
      {
        type: "p",
        text: "Un [[fork]] (fourche) est une mise à jour des règles du réseau. Il sert à ajouter une fonction, corriger une faille ou trancher un désaccord entre les utilisateurs.",
      },
      {
        type: "diagram",
        id: "fork",
        caption: "Soft fork : la chaîne reste unique. Hard fork : elle se sépare, et une nouvelle monnaie apparaît.",
      },
      {
        type: "table",
        head: ["Type", "Ce qui se passe", "Exemple"],
        rows: [
          [
            "Soft fork",
            "Modification compatible : les anciens logiciels continuent de fonctionner, la chaîne reste unique.",
            "[[segwit|SegWit]] (2017), [[taproot|Taproot]] (2021)",
          ],
          [
            "Hard fork",
            "Modification incompatible : si une partie du réseau refuse, la chaîne se sépare en deux monnaies.",
            "Bitcoin Cash (août 2017)",
          ],
        ],
      },
      {
        type: "cas",
        title: "l'adresse sur deux chaînes",
        text: "Un suspect détient des bitcoins depuis 2016 sur une adresse commençant par 3. Il les a tous vendus en 2019.",
        question: "Reste-t-il quelque chose à chercher sur cette adresse ?",
        answer:
          "Peut-être. L'adresse existait avant la séparation de Bitcoin Cash (après le bloc 478 558, en août 2017) : son solde de l'époque a été « dupliqué » en BCH, contrôlé par la même clé privée. Si ces BCH n'ont jamais été déplacés, ils sont toujours là. Vérifiez l'adresse sur un explorateur Bitcoin Cash (Blockchair, par exemple).",
      },
    ],
    quiz: [
      {
        q: "Comment s'appelle le nombre que le mineur fait varier ?",
        options: ["Le nonce", "Le txid", "Le halving"],
        answer: 0,
        why: "Le nonce (« number used once ») est le seul champ libre du bloc : on le change jusqu'à trouver une empreinte valide.",
      },
      {
        q: "Combien de bitcoins existeront au maximum ?",
        options: ["21 millions", "100 millions", "Aucune limite"],
        answer: 0,
        why: "Le halving divise la récompense par deux tous les 210 000 blocs : la somme converge vers 21 millions.",
      },
      {
        q: "Une sortie de 0,0371 BTC va vers une adresse jamais utilisée ; l'autre reçoit exactement 0,5 BTC. La première est probablement…",
        options: ["Le destinataire", "La monnaie rendue à l'expéditeur", "Un mineur"],
        answer: 1,
        why: "Adresse neuve et montant quelconque : deux indices de monnaie rendue. À qualifier de probable.",
      },
      {
        q: "Un hard fork peut…",
        options: ["Créer une nouvelle monnaie", "Effacer d'anciennes transactions", "Passer inaperçu de tous"],
        answer: 0,
        why: "Quand une partie du réseau refuse la mise à jour, la chaîne se sépare : Bitcoin Cash est né ainsi.",
      },
    ],
  },
  {
    slug: "ethereum",
    title: "Ethereum : contrats, gas et validateurs",
    minutes: 6,
    summary: "L'ordinateur mondial : contrats intelligents, jetons, frais en gas et preuve d'enjeu.",
    sources: [{ id: "livre-blanc-eth" }],
    blocks: [
      {
        type: "p",
        text: "Ethereum a été imaginé par Vitalik Buterin et décrit dans un livre blanc comme une « plateforme de contrats intelligents et d'applications décentralisées ». Sa monnaie s'appelle l'ether ([[eth|ETH]]).",
      },
      {
        type: "chiffres",
        items: [
          { value: "2014", label: "levée de fonds : environ 31 000 BTC (≈ 18 M$)" },
          { value: "2015", label: "premier bloc, le 30 juillet" },
          { value: "12 s", label: "entre deux blocs" },
          { value: "32 ETH", label: "minimum pour devenir validateur" },
        ],
      },
      {
        type: "p",
        text: "Le projet a été financé par une [[ico|ICO]] (« initial coin offering », une levée de fonds en cryptomonnaies) en juillet 2014 : des investisseurs ont envoyé des bitcoins contre de futurs ethers. Le tout premier bloc, le « genesis block », attribuait environ 72 millions d'ethers (60 millions vendus, 12 millions pour les fondateurs) ; il se consulte sur etherscan.io/block/0.",
      },
      { type: "h", text: "Un ordinateur partagé : l'EVM" },
      {
        type: "p",
        text: "Là où Bitcoin tient surtout un registre de paiements, Ethereum fait tourner des programmes. Tous les nœuds exécutent le même code dans une machine virtuelle commune, l'[[evm|EVM]], comme un immense ordinateur partagé. Les réseaux compatibles (Base, Arbitrum, Polygon, BNB Chain…) utilisent la même machine : mêmes adresses 0x…, mêmes outils (voir <</cours/blockchains|les principales blockchains>>).",
      },
      {
        type: "cards",
        items: [
          {
            front: "Smart contract",
            back: "Programme déposé sur la blockchain : il s'exécute tout seul et ne peut plus être modifié. Il a sa propre adresse 0x…",
          },
          {
            front: "DApp",
            back: "Application décentralisée : un site dont la logique tourne dans des contrats (échange, prêt, jeu…).",
          },
          {
            front: "ERC-20",
            back: "Norme des jetons interchangeables créés par un contrat : USDT, USDC… Leurs frais se paient en ETH.",
          },
          { front: "ERC-721", back: "Norme des NFT : chaque jeton est unique et numéroté." },
          {
            front: "Validateur",
            back: "Équivalent du mineur depuis 2022 : il bloque des ETH en garantie pour valider les blocs.",
          },
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Sur Ethereum, une adresse peut être une personne (portefeuille) ou un **contrat**. Les explorateurs l'indiquent (« Contract »). Envoyer des fonds à un contrat, c'est les confier à un programme : il faut regarder ce qu'il en fait (échange, pont, mélangeur…).",
      },
      { type: "h", text: "La preuve d'enjeu" },
      {
        type: "p",
        text: "Depuis « The Merge », le 15 septembre 2022, Ethereum n'utilise plus le minage mais la [[pos|preuve d'enjeu]]. Les [[validateur|validateurs]] immobilisent des ETH en garantie ([[staking]], de 32 à 2 048 ETH par validateur). Pour chaque bloc, l'un d'eux est tiré au sort pour le proposer, les autres l'attestent. Un validateur malhonnête perd une partie de sa mise. Ce système valide plus vite et consomme beaucoup moins d'énergie, mais il est considéré comme moins décentralisé.",
      },
      {
        type: "table",
        head: ["", "Bitcoin", "Ethereum"],
        rows: [
          ["Consensus", "Preuve de travail (minage)", "Preuve d'enjeu (depuis 2022)"],
          ["Qui valide", "Mineurs (puissance de calcul)", "Validateurs (ETH en garantie)"],
          ["Un bloc toutes les", "10 minutes", "12 secondes"],
          ["Récompense", "Nouveaux BTC et frais", "Nouveaux ETH et pourboires"],
          ["Modèle", "Pièces (UTXO)", "Comptes (soldes)"],
        ],
      },
      { type: "h", text: "Les frais : le gas" },
      {
        type: "p",
        text: "Chaque opération coûte du [[gas]], une unité de travail : 21 000 gas pour un simple envoi d'ETH, bien davantage pour un échange sur une DApp. Le prix du gas se compte en [[gwei]] (1 gwei = 0,000000001 ETH).",
      },
      {
        type: "diagram",
        id: "gas",
        caption:
          "Frais = gas utilisé × (frais de base + pourboire). Les frais de base sont détruits, le pourboire va au validateur.",
      },
      {
        type: "p",
        text: "Depuis 2021 (mise à jour [[eip-1559|EIP-1559]]), la part « frais de base » est [[burn|brûlée]] : ces ETH sont détruits. Les validateurs reçoivent de nouveaux ETH à chaque époque (32 blocs) ; quand le réseau est très utilisé, il peut se détruire plus d'ETH qu'il ne s'en crée.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Les frais se paient toujours en ETH, même pour envoyer des USDT. Un portefeuille sans ETH ne peut plus rien déplacer : c'est pourquoi un escroc envoie souvent un peu d'ETH à une adresse juste avant de la vider. Ce petit envoi relie les deux adresses.",
      },
      {
        type: "cas",
        title: "le petit envoi d'ETH",
        text: "Une adresse 0x… qui détient 40 000 USDT reçoit 0,01 ETH d'une autre adresse. Une minute plus tard, les USDT partent.",
        question: "Que vous apprend le petit envoi d'ETH ?",
        answer:
          "Il sert à payer le gas. L'adresse qui l'a envoyé est très probablement contrôlée par la même personne ou par un complice : elle « alimente » le portefeuille. C'est un lien à ajouter au dossier (probable) et une piste à remonter : d'où vient cet ETH ?",
      },
    ],
    quiz: [
      {
        q: "Depuis 2022, qui valide les blocs Ethereum ?",
        options: ["Des mineurs", "Des validateurs qui ont mis des ETH en garantie", "La fondation Ethereum"],
        answer: 1,
        why: "The Merge (15 septembre 2022) a remplacé le minage par la preuve d'enjeu.",
      },
      {
        q: "En quoi paie-t-on les frais d'un envoi d'USDT sur Ethereum ?",
        options: ["En USDT", "En ETH", "En euros"],
        answer: 1,
        why: "Le gas se paie toujours dans la monnaie du réseau : l'ETH.",
      },
      {
        q: "Une adresse marquée « Contract » sur Etherscan est…",
        options: ["Un programme", "Forcément une plateforme d'échange", "Une adresse sanctionnée"],
        answer: 0,
        why: "C'est un contrat intelligent : jeton, échangeur, pont, mélangeur… Il faut regarder lequel.",
      },
    ],
  },
  {
    slug: "defi-nft",
    title: "Applications décentralisées : DeFi, ponts et NFT",
    minutes: 5,
    summary: "Échanger, prêter ou changer de réseau sans intermédiaire, et les jetons uniques (NFT).",
    blocks: [
      {
        type: "p",
        text: "La [[defi|finance décentralisée]] (DeFi) reproduit les services d'une banque (échanger, prêter, placer) sans organisme de confiance : ce sont des contrats sur la blockchain qui font le travail. Il n'y a ni guichet, ni compte, ni vérification d'identité.",
      },
      {
        type: "table",
        head: ["Service", "Finance classique", "DeFi"],
        rows: [
          ["Échanger", "Bureau de change, plateforme", "Échangeur décentralisé (Uniswap…)"],
          ["Prêter, emprunter", "Banque", "Protocole de prêt (Aave…)"],
          ["Placer", "Livret, assurance-vie", "[[staking|Staking]], [[pool-liquidite|pool de liquidité]]"],
          ["Changer de réseau", "Virement international", "[[pont|Pont]] (bridge)"],
        ],
      },
      { type: "h", text: "Les pools de liquidité" },
      {
        type: "p",
        text: "Un échangeur décentralisé ne met pas en relation un acheteur et un vendeur : il puise dans une réserve, le pool. Des fournisseurs de liquidité y déposent deux jetons (par exemple ETH et USDT) et touchent une part des frais ; les utilisateurs échangent l'un contre l'autre.",
      },
      {
        type: "diagram",
        id: "pool",
        caption: "Les fournisseurs remplissent la réserve, les utilisateurs y échangent un jeton contre l'autre.",
      },
      { type: "h", text: "Les échangeurs décentralisés (DEX)" },
      {
        type: "p",
        text: "Un [[echange-decentralise|DEX]] comme Uniswap permet d'échanger (« swapper ») des jetons d'un même réseau, de pair à pair, sans intermédiaire, contrairement à un échangeur centralisé comme Binance. Pour l'enquêteur, il n'y a personne à requérir : on suit le jeton obtenu (voir <</cours/plateformes|CEX ou DEX>>).",
      },
      { type: "h", text: "Les ponts (bridges)" },
      {
        type: "p",
        text: "Un [[pont]] relie deux blockchains : on dépose des jetons d'un côté, on récupère l'équivalent de l'autre, sans avoir à les vendre puis les racheter.",
      },
      {
        type: "diagram",
        id: "pont",
        caption: "Le pont verrouille les jetons sur le premier réseau et les libère sur le second.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Un pont n'est pas une fin de piste. Cherchez la transaction d'arrivée sur l'autre réseau : même heure à quelques minutes près, même montant moins les frais, souvent la même adresse 0x…. Les explorateurs des ponts et des outils comme <</cours/explorateurs|DeBank ou Arkham>> aident à faire le lien.",
      },
      { type: "h", text: "Les NFT" },
      {
        type: "p",
        text: "Un [[nft|NFT]] (jeton non fongible) est un certificat de propriété unique, inscrit sur la blockchain, qui renvoie à un bien numérique ou matériel. Fongible veut dire interchangeable : une affiche d'un tableau de Monet en vaut une autre ; le tableau original, lui, est unique.",
      },
      {
        type: "diagram",
        id: "nft",
        caption: "Un NFT permet d'identifier son créateur, son numéro unique, son contenu et son propriétaire actuel.",
      },
      {
        type: "list",
        items: [
          "**Jeux vidéo** : cartes de jeu, équipements de personnages.",
          "**Art** : images, musique, photos, objets.",
          "**Immobilier** : certifier la propriété d'un bien.",
          "**Logistique** : garantir la fiabilité des données d'une chaîne d'approvisionnement.",
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Les NFT servent aussi à blanchir : on achète un NFT avec de l'argent sale puis on le revend « proprement », parfois à soi-même. Des complices peuvent multiplier les offres pour faire monter artificiellement le prix (wash trading). Un NFT se saisit comme une cryptomonnaie : décrire le support, le nom, le type et la quantité.",
      },
      {
        type: "cas",
        title: "le NFT à 600 ETH",
        text: "Deux adresses s'échangent plusieurs fois le même NFT à des prix croissants, jusqu'à 600 ETH. Puis une troisième adresse l'achète à ce prix.",
        question: "Que faut-il vérifier ?",
        answer:
          "Si les adresses sont liées : mêmes sources de fonds, ETH de frais venant de la même adresse, même plateforme. Des ventes en boucle entre adresses liées gonflent le prix (wash trading). L'acheteur final peut être une victime, ou la vente peut servir à justifier l'origine de fonds sales.",
      },
    ],
    quiz: [
      {
        q: "Sur un DEX, à qui adresser une réquisition pour identifier un utilisateur ?",
        options: ["Au DEX", "À personne : c'est un programme, on suit le jeton obtenu", "À la fondation Ethereum"],
        answer: 1,
        why: "Un DEX est un contrat, sans société ni fichier clients. La piste continue avec le jeton reçu.",
      },
      {
        q: "Que fait un pont ?",
        options: [
          "Il fait passer des jetons d'une blockchain à une autre",
          "Il mélange les fonds de plusieurs personnes",
          "Il convertit en euros",
        ],
        answer: 0,
        why: "Verrouillés d'un côté, libérés de l'autre : il faut chercher la transaction d'arrivée.",
      },
      {
        q: "Que signifie « non fongible » ?",
        options: ["Unique, non interchangeable", "Gratuit", "Anonyme"],
        answer: 0,
        why: "Chaque NFT a son identifiant propre ; deux NFT ne se valent pas.",
      },
    ],
  },
  {
    slug: "plainte",
    title: "Recevoir la plainte d'une victime",
    minutes: 7,
    summary:
      "Cinq conseils pour une plainte exploitable : plateforme ou protocole, rôle de la crypto, transaction réelle ou non, bonnes questions, résumé des faits.",
    sources: [{ id: "amf-listes-blanches" }, { id: "amf-listes-noires" }],
    blocks: [
      {
        type: "p",
        text: "Une plainte bien prise fait gagner des semaines : elle oriente les réquisitions, permet de rapprocher les affaires et alimente le renseignement criminel. Cinq réflexes suffisent.",
      },
      { type: "h", text: "1. Distinguer la plateforme et le protocole" },
      {
        type: "p",
        text: "D'un côté, les réseaux ([[blockchain|blockchains]]) sur lesquels circulent les cryptos ; de l'autre, les intermédiaires commerciaux (plateformes, applications) qui achètent, vendent, conservent ou échangent pour le compte de leurs clients. Sans intermédiaire, la victime agit directement sur la blockchain : elle doit alors être la seule à connaître sa clé privée ou sa [[seed|phrase de récupération]].",
      },
      {
        type: "note",
        tone: "terrain",
        text: "La victime cite une plateforme absente de la <<src:amf-listes-blanches|liste des prestataires autorisés de l'AMF>> ? C'est probablement un **site fictif** : escroquerie au faux investissement. Vérifier aussi la <<src:amf-listes-noires|liste noire de l'AMF>>.",
      },
      { type: "h", text: "2. Comprendre le rôle de chaque crypto dans l'infraction" },
      {
        type: "table",
        head: ["Rôle", "Exemple"],
        rows: [
          ["Prétexte", "Un faux placement en ether (ETH) sert d'appât ; en réalité, l'escroc collecte des euros."],
          ["Objet", "Des SOL sont volés sur le portefeuille de la victime."],
          ["Moyen de paiement", "Un maître chanteur exige d'être payé en bitcoins (BTC)."],
          ["Outil de blanchiment", "Le produit d'un trafic de stupéfiants est converti ensuite en USDT."],
        ],
      },
      { type: "h", text: "3. Vérifier qu'une transaction crypto a bien eu lieu" },
      {
        type: "p",
        text: "Sous une même qualification, les modes opératoires diffèrent. Dans le **faux service client**, l'escroc se fait passer pour une société connue et pousse la victime à envoyer ses cryptos de son portefeuille vers le sien : des cryptos ont réellement circulé sur une blockchain. Dans le **faux investissement**, l'escroc collecte souvent des euros (virement, carte) pour un placement « en crypto » qui n'existe que sur un faux site : la victime n'a perdu que des euros.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Dans le logiciel de rédaction, ne choisir un préjudice « bitcoin », « monnaie virtuelle » ou « autre devise » que si des cryptos ont réellement été perdues. Dans tous les cas, indiquer dans le résumé des faits et dans le commentaire du préjudice le **montant en euros** (ou son équivalent) **et l'actif concerné**.",
      },
      { type: "h", text: "4. Poser les bonnes questions" },
      {
        type: "checklist",
        title: "Questions sur le mode opératoire",
        items: [
          "Comment les auteurs ont-ils contacté la victime ? (réseau social, appel, messagerie, courriel, publicité)",
          "Quelles applications ou quels logiciels la victime a-t-elle installés, sur son téléphone ou son ordinateur ?",
          "Lui a-t-on fait installer un logiciel de prise en main à distance (AnyDesk, Iperius Remote…) ?",
          "Quelle transaction a eu lieu, sous quelle forme, au profit de qui ? Quel actif a été utilisé, perdu, volé ou extorqué ?",
          "Pour chaque adresse crypto notée en procédure : qui la contrôle, quel actif, quelle quantité, à quoi a-t-elle servi ?",
        ],
      },
      { type: "h", text: "5. Rédiger un résumé des faits utile" },
      {
        type: "list",
        items: [
          "Des **phrases courtes**, sans formulation ambiguë.",
          "Le **préjudice total en euros** (ou équivalent), puis le montant de chaque crypto utilisée, perdue, volée ou extorquée.",
          "Les **mots-clés** du mode opératoire, en majuscules, pour que les affaires puissent être rapprochées : FAUX INVESTISSEMENT, FAUX EMPLOI, FAUX SERVICE CLIENT, FAUSSE ROMANCE, CHANTAGE, RANÇONGICIEL, EXTORSION, VIOLENCE, HAMEÇONNAGE, DRAINEUR, VOL.",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Le résumé des faits est le champ le plus exploité pour le traitement des données judiciaires et le renseignement criminel : il doit se comprendre seul, sans relire la procédure. Ensuite, voir <</cours/enquete|Les cryptos dans l'enquête>> pour les éléments techniques à recueillir.",
      },
      {
        type: "cas",
        title: "« J'ai investi dans le bitcoin »",
        text: "Une victime a fait trois virements de 5 000 € vers un compte bancaire lituanien pour « acheter du bitcoin » sur un site qui affiche aujourd'hui 31 000 € de gains. Elle n'a jamais eu de portefeuille ni de compte sur une plateforme.",
        question: "Quel préjudice indiquez-vous, et quels mots-clés ?",
        answer:
          "Aucune crypto n'a circulé : le préjudice est de 15 000 € en euros, pas en « monnaie virtuelle ». Résumé : FAUX INVESTISSEMENT, site absent de la liste blanche de l'AMF (vérifier la liste noire), trois virements vers un compte en Lituanie. Les premiers actes visent la banque destinataire, pas une blockchain.",
      },
    ],
    quiz: [
      {
        q: "La victime a viré des euros vers un faux site de placement en cryptos. Le préjudice à saisir est…",
        options: [
          "En « monnaie virtuelle »",
          "En euros, car aucune crypto n'a circulé",
          "Nul, puisque les gains affichés existent",
        ],
        answer: 1,
        why: "Dans le faux investissement, la crypto n'est qu'un prétexte : seule de la monnaie ayant cours légal a été perdue.",
      },
      {
        q: "Une plateforme citée par la victime n'apparaît pas dans la liste des prestataires autorisés de l'AMF. Hypothèse la plus probable ?",
        options: [
          "Une plateforme étrangère sérieuse",
          "Un site fictif d'escroquerie au faux investissement",
          "Une erreur de l'AMF",
        ],
        answer: 1,
        why: "Seuls les prestataires autorisés peuvent servir des clients en France ; l'absence de la liste est un signal fort, à confirmer par la liste noire.",
      },
      {
        q: "Un rançongiciel exige un paiement en bitcoins. Quel est le rôle du bitcoin dans l'infraction ?",
        options: ["Objet", "Moyen de paiement", "Prétexte"],
        answer: 1,
        why: "Le bitcoin sert à payer la rançon : c'est un moyen de paiement, à tracer depuis l'adresse fournie par l'auteur.",
      },
    ],
  },
  {
    slug: "enquete",
    title: "Les cryptos dans l'enquête : des faits aux réquisitions",
    minutes: 8,
    summary:
      "Analyser les faits, recueillir les bons éléments, qualifier, se renseigner sur une adresse et savoir à qui demander de l'aide.",
    sources: [{ id: "cpp-60-1" }, { id: "cpp-77-1-1" }, { id: "cpp-99-3" }],
    blocks: [
      {
        type: "p",
        text: "Face à un dossier où apparaissent des cryptos, quatre questions structurent le début de l'enquête :",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Quelle est la **place de la crypto** dans le dossier ? Moyen de paiement, bien volé, produit à blanchir…",
          "Quels **éléments techniques** recueillir auprès de la victime ?",
          "Quelles **infractions** relever ?",
          "Quels seront mes **premiers actes** d'enquête ?",
        ],
      },
      {
        type: "checklist",
        title: "À recueillir auprès de la victime",
        items: [
          "Les adresses d'envoi et de réception, copiées en entier, et les identifiants de transaction (txid)",
          "Le réseau (Bitcoin, Ethereum, Tron…) et la cryptomonnaie (BTC, USDT…)",
          "Les captures d'écran du portefeuille et de la plateforme, avec date et heure",
          "Le nom de la plateforme ou de l'application, l'identifiant du compte",
          "Les échanges avec l'escroc : site, numéros, messageries, adresses de courriel",
          "Les relevés bancaires : virements vers une plateforme (Binance, Coinhouse…)",
          "Ce que la victime a pu donner : identifiants, phrase de récupération, logiciel de prise en main à distance",
        ],
      },
      { type: "h", text: "Quatre situations types" },
      {
        type: "table",
        head: ["Situation", "Qualification possible", "Premiers actes"],
        rows: [
          [
            "Un « conseiller » fait ouvrir un compte crypto en Lituanie, reçoit les identifiants, promet du trading ; la victime vire des euros, les fonds disparaissent.",
            "Escroquerie (faux placement), blanchiment",
            "Réquisition à la plateforme (identité, IP, retraits), traçage des retraits, comptes bancaires",
          ],
          [
            "Compte crypto en ligne piraté ; la victime affirme n'avoir rien fait.",
            "Accès frauduleux à un système de traitement automatisé de données ([[stad|STAD]]), vol",
            "Connexions et IP auprès de la plateforme, hameçonnage, traçage des fonds",
          ],
          [
            "La victime utilise Electrum sur son ordinateur ; un jour, le portefeuille est vide.",
            "Extraction frauduleuse de données (logiciel malveillant)",
            "Examen de l'ordinateur (faux Electrum, virus), traçage des fonds sortants",
          ],
          [
            "Vente d'une moto payée « par un [[portefeuille-materiel|Ledger]] avec les BTC dessus » ; le lendemain, plus rien.",
            "Escroquerie",
            "Traçage depuis l'adresse du Ledger, plateformes de sortie",
          ],
        ],
      },
      {
        type: "cas",
        title: "le Ledger « déjà rempli »",
        text: "L'acheteur de la moto a remis au vendeur un Ledger contenant 0,4 BTC. Le lendemain, le Ledger affiche 0.",
        question: "Comment les bitcoins ont-ils pu partir alors que le vendeur a le boîtier ?",
        answer:
          "Celui qui a préparé le Ledger connaissait la [[seed|phrase de récupération]] (il l'a générée ou notée). Avec elle, il a reconstitué le portefeuille ailleurs et vidé les fonds. Un portefeuille matériel n'est sûr que si l'on génère soi-même la phrase. Piste : tracer la transaction de vidage depuis l'adresse du Ledger.",
      },
      { type: "h", text: "Qualifier les faits" },
      {
        type: "table",
        head: ["Faits", "Qualifications fréquentes"],
        rows: [
          [
            "Faux placement, faux conseiller",
            "Escroquerie (<<src:cp-313-1|art. 313-1 CP>>), en bande organisée le cas échéant",
          ],
          [
            "Rançongiciel",
            "Extorsion (<<src:cp-312-1|art. 312-1 CP>>), atteintes aux systèmes de traitement automatisé de données (<<src:cp-323-1|art. 323-1 CP>> et suivants)",
          ],
          [
            "Piratage d'un portefeuille",
            "Extraction frauduleuse de données d'un système (<<src:cp-323-3|art. 323-3 CP>>)",
          ],
          [
            "Minage à l'insu de la victime (cryptojacking)",
            "Atteinte à un système de traitement automatisé de données",
          ],
          [
            "Administrer un marché illicite du darknet",
            "Délit de l'<<src:cp-323-3-2|art. 323-3-2 CP>> (créé par la <<src:loi-lopmi|loi du 24 janvier 2023>>)",
          ],
          ["Fonds confiés puis détournés", "Abus de confiance (<<src:cp-314-1|art. 314-1 CP>>)"],
          ["Conversion, dissimulation des fonds", "[[blanchiment|Blanchiment]] (<<src:cp-324-1|art. 324-1 CP>>)"],
        ],
      },
      { type: "h", text: "Se renseigner sur l'environnement" },
      {
        type: "table",
        head: ["Côté faits", "Côté crypto"],
        rows: [
          [
            "Affaires similaires : [[taj|TAJ]] (traitement d'antécédents judiciaires), [[pharos|Pharos]] (plateforme de signalement des contenus illicites en ligne), <<src:amf-listes-noires|listes noires de l'AMF>>, autres unités saisies",
            "Analyse des adresses : DeBank, Rabby, WalletExplorer (montants, réseaux, jetons, NFT, staking)",
          ],
          [
            "Signalements publics : Chainabuse, hacked.slowmist (piratages), Arkham Intelligence",
            "Adresses de plateformes, de ponts, d'interaction : qui a envoyé, qui a reçu",
          ],
          [
            "kycnot.me : services crypto sans vérification d'identité",
            "Contrats : créateur, propriétaire (Etherscan, de.fi scanner, Certik)",
          ],
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Objectif : savoir **tout ce qu'a fait cette adresse**, sur tous les réseaux, avant la première réquisition. Dans Kryptoflux, collez l'adresse sur la page <</recherche|Recherche>> : les réseaux compatibles Ethereum sont analysés d'un coup.",
      },
      { type: "h", text: "Découvrir des actifs avant l'interpellation" },
      {
        type: "list",
        items: [
          "**Sources ouvertes** : une adresse se consulte sur un explorateur (solde, historique). Les points de sortie (plateformes, distributeurs) sont des carrefours où surveiller l'arrivée des fonds.",
          "**Distributeurs de cryptos** : la carte coinatmradar.com les recense ; la vidéoprotection à proximité peut identifier les utilisateurs.",
          "**Écoutes, mails, SMS** : repérer des adresses (1…, 3…, bc1…, 0x…, T…) ou des suites de 12 à 24 mots.",
          "**Banques** : virements vers des plateformes, achats de Ledger ou de Trezor.",
          "**Fournisseur d'électricité** : une consommation anormale peut révéler une ferme de minage.",
          "**Finances publiques** : comptes d'actifs numériques à l'étranger (déclaration 3916-bis), plus-values déclarées.",
        ],
      },
      { type: "h", text: "Les réquisitions" },
      {
        type: "p",
        text: "Un [[psan|PSAN]] enregistré auprès de l'AMF doit identifier ses clients et vérifier leur identité ([[kyc|KYC]]) : il détient beaucoup d'informations, obtenues par réquisition (art. <<src:cpp-60-1|60-1>>, <<src:cpp-77-1-1|77-1-1>> et <<src:cpp-99-3|99-3>> CPP). Un modèle est prêt sur la page <</requisition|Réquisition>>. Ce que l'on peut obtenir :",
      },
      {
        type: "list",
        items: [
          "L'identité déclarée et les pièces d'identité, l'adresse postale, le courriel, le téléphone.",
          "Les adresses IP, dates et heures de connexion, les appareils utilisés.",
          "Les adresses crypto du compte, le solde, l'historique des dépôts et retraits.",
          "Les moyens de paiement : comptes bancaires, cartes.",
          "Les messages échangés avec le support ou avec d'autres utilisateurs.",
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Toujours vérifier les **prête-noms** et les usurpations d'identité : le titulaire du compte n'est pas forcément l'auteur. Une réquisition donne des informations mais ne bloque rien : le gel exige une décision judiciaire (voir <</cours/saisie|Saisir et confisquer>>). Certaines plateformes étrangères peuvent prévenir leur client : prudence.",
      },
      { type: "h", text: "Selon le siège de la société" },
      {
        type: "table",
        head: ["Société", "Demande", "Fondement"],
        rows: [
          [
            "En France",
            "Réquisition",
            "Art. <<src:cpp-60-1|60-1>>, <<src:cpp-77-1-1|77-1-1>> ou <<src:cpp-99-3|99-3>> CPP",
          ],
          [
            "Dans l'Union européenne",
            "[[dee|Décision d'enquête européenne]] (DEE), validée par un magistrat",
            "Art. 694-15 et suivants CPP",
          ],
          [
            "Hors de l'Union",
            "[[entraide|Demande d'entraide pénale internationale]] (DEPI)",
            "Traité d'entraide judiciaire (MLAT) ou réciprocité",
          ],
        ],
      },
      {
        type: "p",
        text: "En pratique, beaucoup de plateformes étrangères répondent à une simple réquisition pour **identifier** un client ; la DEE ou la DEPI reste nécessaire quand elles refusent, et toujours pour un gel. Les coordonnées des principales plateformes et la liste des données qu'elles communiquent sont tenues à jour par le [[guti|GUTI]].",
      },
      { type: "h", text: "L'enquête sous pseudonyme" },
      {
        type: "p",
        text: "Quand le suspect vend ou achète en ligne, une enquête sous pseudonyme, menée par des enquêteurs habilités, peut permettre : un achat de confiance, d'obtenir de nouveaux éléments (mails, messageries), de faire payer dans une cryptomonnaie plus traçable, ou de provoquer un rendez-vous.",
      },
      { type: "h", text: "La chaîne cyber : à qui demander de l'aide" },
      {
        type: "table",
        head: ["Niveau", "Contacts"],
        rows: [
          ["Proximité", "Votre référent Fintech local ; la communauté Fintech (groupe Tchap)"],
          [
            "Gendarmerie",
            "[[guti|GUTI]] (guichet unique téléphonie et internet), CYBER.A.I.D.E, [[c3n|C3N]] et son groupe crypto",
          ],
          ["Police", "Office anti-cybercriminalité (OFAC, à ne pas confondre avec le service américain des sanctions)"],
          [
            "Ministère",
            "Groupe crypto du [[comcyber-mi|COMCYBER-MI]] (commandement du ministère de l'Intérieur dans le cyberespace) (demande par la boîte organique)",
          ],
          ["Saisie", "Agrasc, à contacter avant toute saisie : crypto.agrasc@agrasc.gouv.fr"],
        ],
      },
    ],
    quiz: [
      {
        q: "Une réquisition à une plateforme permet-elle de geler le compte ?",
        options: [
          "Oui, toujours",
          "Non : elle donne des informations, le gel exige une décision judiciaire",
          "Seulement si la plateforme est étrangère",
        ],
        answer: 1,
        why: "Réquisition = information. Saisie ou gel = ordonnance (ou PV d'[[opj|OPJ]] autorisé), puis [[certificat-gel|certificat de gel]] à l'étranger.",
      },
      {
        q: "La victime a reçu un Ledger « déjà rempli » qui s'est vidé. Cause la plus probable ?",
        options: ["Une panne", "Celui qui l'a préparé connaissait la phrase de récupération", "Un mineur l'a vidé"],
        answer: 1,
        why: "La phrase permet de reconstituer le portefeuille n'importe où : le boîtier ne protège rien si la phrase est connue d'un autre.",
      },
      {
        q: "Le titulaire d'un compte identifié par réquisition est-il forcément l'auteur ?",
        options: ["Oui", "Non : vérifier prête-noms et usurpations d'identité"],
        answer: 1,
        why: "Les réseaux criminels utilisent des comptes ouverts au nom de tiers, rémunérés ou trompés.",
      },
    ],
  },
  {
    slug: "perquisition",
    title: "La perquisition : trouver les cryptos",
    minutes: 8,
    summary:
      "Préparer l'équipe, repérer phrases, boîtiers et applications, constater sur un appareil allumé et rédiger le PV d'identification.",
    sources: [{ id: "cpp-56" }, { id: "cpp-57-1" }],
    blocks: [
      {
        type: "p",
        text: "En perquisition, les cryptos ne se voient pas : ce que l'on cherche, ce sont les moyens d'y accéder. Une feuille de mots, un boîtier USB ou une application ouverte peuvent représenter toute la fortune du mis en cause.",
      },
      {
        type: "note",
        tone: "attention",
        text: "**Sensibilisez toute l'équipe avant d'entrer.** Une liste de mots anglais sur un papier, une plaque de métal gravée ou un boîtier qui ressemble à une clé USB ne doivent être ni négligés ni jetés.",
      },
      {
        type: "diagram",
        id: "perquisition",
        caption:
          "Sur un appareil allumé, regarder avant d'éteindre ; dans les lieux, chercher les supports de la phrase et les boîtiers.",
      },
      {
        type: "checklist",
        title: "Avant la perquisition",
        items: [
          "Combien d'adresses connues, sur quels réseaux, pour quels montants ?",
          "Les fonds sont-ils sur une plateforme (réquisition, gel) ou dans un portefeuille personnel ?",
          "Saisie envisagée : demander à l'Agrasc une adresse de réception par actif et par réseau",
          "Prévoir un ordinateur ou un téléphone de service, une connexion internet, de quoi faire des captures",
          "Désigner qui manipule les appareils et qui rédige",
          "Prévoir l'appui d'un spécialiste (personne qualifiée, groupe d'appui cyber)",
        ],
      },
      { type: "h", text: "Les éléments physiques" },
      {
        type: "table",
        head: ["Élément", "À quoi il ressemble", "Points d'attention"],
        rows: [
          [
            "Phrase de récupération",
            "12, 15, 18, 21 ou 24 mots, souvent en anglais, sur papier, carnet, plaque ou cylindre en métal",
            "Peut être complétée d'un mot secret ([[passphrase]]) ou faire partie d'un portefeuille [[multisig|multisignature]]",
          ],
          [
            "[[portefeuille-materiel|Portefeuille matériel]]",
            "Ledger, Trezor : boîtier type clé USB, carte, montre",
            "Code PIN de 4 à 8 chiffres ; la phrase permet de s'en passer",
          ],
          [
            "Portefeuille papier",
            "Feuille avec des QR codes et des clés",
            "Clé privée en clair : elle donne le contrôle des fonds",
          ],
          [
            "QR code",
            "Imprimé ou affiché en évidence",
            "Peut contenir une adresse ou une clé : le lire avant de conclure",
          ],
          [
            "Carte crypto",
            "Carte de paiement Binance, Crypto.com, Wirex…",
            "Révèle un compte sur une plateforme : à requérir",
          ],
          ["Adresses notées", "Chaînes commençant par 1, 3, bc1, 0x, T…", "Les relever en entier, sans erreur"],
        ],
      },
      { type: "h", text: "Sur un appareil allumé" },
      {
        type: "p",
        text: "Un ordinateur ou un téléphone déverrouillé est une chance : les applications ouvertes donnent accès aux soldes. Avant d'éteindre quoi que ce soit, regardez :",
      },
      {
        type: "list",
        items: [
          "Les **applications** installées : Ledger Live, MetaMask, Exodus, Electrum, Sparrow, Trust Wallet, applications de plateformes (Binance, Coinbase…).",
          "Les **extensions du navigateur** (MetaMask, Rabby, Trust…), les favoris, l'historique de navigation.",
          "Les **mails et messages** : confirmations de dépôt ou de retrait, codes de connexion.",
          "Une **recherche thématique** : fichiers .txt, .docx, tableurs, captures d'écran ; mots de passe ; listes de mots ; adresses.",
          "La **corbeille**, les fichiers récents, l'historique des commandes.",
        ],
      },
      {
        type: "table",
        head: ["Type de portefeuille", "Exemples", "Où chercher"],
        rows: [
          [
            "Site internet (web wallet)",
            "MyEtherWallet, Guarda, comptes Coinbase, CEX.io",
            "Historique, favoris, mots de passe enregistrés",
          ],
          [
            "[[portefeuille-logiciel|Logiciel ou application]]",
            "Electrum, Sparrow (Bitcoin) ; Exodus (multi-réseaux)",
            "Applications installées, fichiers du logiciel",
          ],
          ["Extension de navigateur", "MetaMask, Trust Wallet, Rabby", "Barre d'extensions du navigateur"],
          ["Matériel (portefeuille froid)", "Ledger, Trezor", "Bureau, coffre, trousseau ; logiciel Ledger Live"],
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "L'exploitation d'un support sur place se fait en présence de la personne (art. <<src:cpp-56|56>> et <<src:cpp-57-1|57-1>> CPP) ; à défaut, placement sous scellés pour une exploitation ultérieure par une personne qualifiée. Chaque manipulation est décrite au PV et doublée d'une capture d'écran.",
      },
      { type: "h", text: "Les pièges de la phrase de récupération" },
      {
        type: "list",
        items: [
          "Une même phrase sert sur **plusieurs blockchains** (Bitcoin, Ethereum, Tron…).",
          "Elle génère une **infinité d'adresses** : il faut en vérifier plusieurs par réseau.",
          "Un **mot supplémentaire** (passphrase) crée un portefeuille entièrement différent.",
          "Le fichier du logiciel peut être **chiffré par un mot de passe**.",
          "Elle peut n'être qu'une partie d'un portefeuille **multisignature** (deux clés sur trois, par exemple).",
        ],
      },
      {
        type: "cas",
        title: "la phrase à 0 ETH",
        text: "Vous trouvez une phrase de 12 mots. Restaurée dans MetaMask, elle affiche un solde de 0 ETH.",
        question: "Quelles sont les causes possibles, et que faire ?",
        answer:
          "MetaMask n'affiche que le réseau choisi et le premier compte. Les fonds peuvent être sur un autre réseau (Bitcoin, Tron, BNB Chain, Polygon…), sur un autre compte ou chemin de dérivation, derrière une passphrase, ou déjà partis (l'historique le dira). À faire : tester les autres réseaux et plusieurs adresses avec un outil adapté, hors ligne (Electrum, outil [[bip39|BIP39]], du nom de la norme des phrases de récupération), chercher une passphrase dans les documents saisis et lire l'historique des adresses.",
      },
      {
        type: "cas",
        title: "deux phrases, trois adresses",
        text: "Vous trouvez deux phrases. L'enquête a établi que les fonds étaient sur trois adresses : une Bitcoin commençant par 1, et deux Ethereum commençant par 0x.",
        question: "Comment rattacher chaque adresse à une phrase ?",
        answer:
          "En dérivant, hors ligne, les adresses de chaque phrase sur les bons chemins : m/44'/0' pour une adresse Bitcoin commençant par 1, m/44'/60' pour Ethereum (comptes 0, 1, 2…). Quand l'adresse calculée est identique à celle de l'enquête, la phrase est rattachée. On le consigne au PV (voir <</cours/cles-adresses|clés et dérivation>>).",
      },
      { type: "h", text: "Le procès-verbal d'identification" },
      {
        type: "p",
        text: "Toute découverte de portefeuille fait l'objet d'un PV qui décrit **comment on y accède** : c'est ce qui conditionne la suite (réquisition à une plateforme, ou coopération du titulaire pour un portefeuille personnel).",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Exemple : « Disons avoir découvert dans le téléphone de M. X, en sa présence, un portefeuille de crypto-actifs MetaMask composé à ce jour de XXX ETH valorisés XXX €. Disons que le téléphone fera l'objet d'une expertise ultérieure. Annexons au présent les captures d'écran effectuées. »",
      },
      {
        type: "note",
        tone: "attention",
        text: "La phrase de récupération **ne doit pas figurer en procédure** : elle est placée sous scellé fermé. Quiconque la lit peut vider les fonds.",
      },
      {
        type: "p",
        text: "Sur une copie de disque, des outils repèrent adresses et suites de mots par expressions régulières (X-Ways, script BTCscan diffusé par Europol). Ce sont des candidats : vérifiez chaque adresse sur un explorateur. Une phrase se teste hors ligne dans Electrum ou dans l'outil BIP39.",
      },
    ],
    quiz: [
      {
        q: "Vous trouvez une liste de 24 mots anglais dans un tiroir. Que faire ?",
        options: [
          "La laisser : ce n'est qu'une liste",
          "La saisir sous scellé fermé, sans la recopier en procédure",
          "La photographier et l'annexer au PV",
        ],
        answer: 1,
        why: "C'est sans doute une phrase de récupération : elle donne le contrôle des fonds et ne doit circuler dans aucune pièce.",
      },
      {
        q: "Une phrase restaurée affiche 0 ETH. Peut-on conclure qu'elle est vide ?",
        options: ["Oui", "Non : autres réseaux, autres comptes, passphrase, fonds déjà partis…"],
        answer: 1,
        why: "Une phrase couvre plusieurs réseaux et une infinité d'adresses ; un logiciel n'en montre qu'une partie.",
      },
      {
        q: "Un ordinateur allumé est trouvé. Premier réflexe ?",
        options: [
          "L'éteindre pour le placer sous scellé",
          "Regarder les applications et extensions de portefeuille ouvertes avant de l'éteindre",
        ],
        answer: 1,
        why: "Éteint, il peut redevenir chiffré ou verrouillé : les constatations sur système allumé sont précieuses.",
      },
    ],
  },
  {
    slug: "cadre-juridique",
    title: "Le cadre juridique des actifs numériques",
    minutes: 8,
    summary:
      "Ce que dit la loi : définition, PSAN et MiCA, obligations des plateformes, blanchiment et services spécialisés.",
    sources: [
      { id: "cmf-l54-10-1" },
      { id: "mica" },
      { id: "tfr" },
      { id: "dac8" },
      { id: "loi-narcotrafic" },
      { id: "amf-listes-blanches" },
      { id: "amf-listes-noires" },
      { id: "acpr" },
      { id: "tracfin" },
      { id: "gafi" },
    ],
    blocks: [
      {
        type: "p",
        text: "En droit français, les actifs numériques sont des **biens meubles incorporels** : on peut les saisir et les confisquer. Ce ne sont pas des monnaies au sens légal : ils ne sont ni émis ni garantis par une banque centrale.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Le <<src:cmf-l54-10-1|code monétaire et financier (art. L. 54-10-1)>>, issu de la <<src:loi-pacte|loi PACTE>> du 22 mai 2019, a défini les actifs numériques : les jetons et « toute représentation numérique d'une valeur qui n'est pas émise ou garantie par une banque centrale ou par une autorité publique […] mais qui est acceptée […] comme un moyen d'échange ». Depuis le 1er juillet 2026, il renvoie au crypto-actif du <<src:mica|règlement MiCA>> : « une représentation numérique d'une valeur ou d'un droit pouvant être transférée et stockée de manière électronique, au moyen de la technologie des registres distribués ou d'une technologie similaire ».",
      },
      {
        type: "table",
        head: ["Catégorie", "Exemples"],
        rows: [
          ["Cryptomonnaies", "Bitcoin, ether, Monero"],
          ["Jetons fongibles", "Stablecoins (USDT, USDC), jetons utilitaires, jetons ERC-20"],
          ["Jetons non fongibles", "NFT : œuvres, objets de jeu"],
        ],
      },
      {
        type: "p",
        text: "À ne pas confondre avec la monnaie électronique (carte prépayée, porte-monnaie électronique), qui est une créance en euros sur un émetteur.",
      },
      { type: "h", text: "Les plateformes : PSAN, CASP et « exchangers »" },
      {
        type: "p",
        text: "Jusqu'au 30 juin 2026, une plateforme qui conservait des cryptos pour ses clients, les achetait ou vendait contre des euros, les échangeait ou exploitait une bourse devait être enregistrée auprès de l'[[amf|AMF]] (Autorité des marchés financiers), après avis de l'[[acpr|ACPR]] (Autorité de contrôle prudentiel et de résolution, adossée à la Banque de France) : c'était un [[psan|PSAN]], prestataire de services sur actifs numériques. Le <<src:mica|règlement européen MiCA>>, applicable depuis le 30 décembre 2024, crée un agrément valable dans toute l'Union : le [[casp|prestataire de services sur crypto-actifs]] (PSCA, ou CASP en anglais). Depuis le 1er juillet 2026, fin de la période transitoire, seuls les prestataires agréés MiCA peuvent servir des clients en France ; les dossiers plus anciens parlent encore de PSAN. Une plateforme étrangère qui ne vise pas la France n'a pas d'obligation d'enregistrement : par convention, on l'appelle « exchanger ».",
      },
      {
        type: "table",
        head: ["", "PSAN ou CASP", "« Exchanger » étranger"],
        rows: [
          [
            "Autorisation",
            "Agrément MiCA (l'AMF en France) ; enregistrement PSAN avant juillet 2026",
            "Aucune en France",
          ],
          [
            "Identification des clients",
            "Obligatoire, quel que soit le montant (depuis 2021)",
            "Selon ses règles internes",
          ],
          [
            "Réquisition",
            "Directe (code de procédure pénale)",
            "Souvent acceptée pour identifier ; entraide pour le reste",
          ],
          ["Saisie", "Ordonnance ou PV d'OPJ, transfert à l'Agrasc", "Certificat de gel (UE) ou demande d'entraide"],
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "L'AMF publie la <<src:amf-listes-blanches|liste blanche>> des prestataires autorisés et une <<src:amf-listes-noires|**liste noire**>> des sites non autorisés : à consulter dès qu'une victime cite une plateforme. Europol tient une liste des exchangers et de leurs modalités de réquisition.",
      },
      {
        type: "p",
        text: "Les plateformes appliquent aussi la « travel rule » (<<src:tfr|règlement (UE) 2023/1113>>) (transmettre l'identité de l'expéditeur et du bénéficiaire de chaque transfert). Depuis le 1er janvier 2026, la <<src:dac8|directive DAC8>> les oblige à déclarer à l'administration fiscale les opérations de leurs clients.",
      },
      { type: "h", text: "Le blanchiment par les cryptos" },
      {
        type: "diagram",
        id: "blanchiment",
        caption: "Placer l'argent sale, brouiller les pistes, le réinjecter : à chaque bout, une société identifiable.",
      },
      {
        type: "list",
        items: [
          "**Cartes crypto** : dépenser ou retirer des euros depuis un portefeuille crypto, partout dans le monde.",
          "**Distributeurs** : acheter des cryptos contre des espèces. Un opérateur sans l'agrément requis (MiCA depuis le 1er juillet 2026, enregistrement PSAN auparavant) encourt 2 ans d'emprisonnement et 30 000 € d'amende (<<src:cmf-l572-23|art. L. 572-23 CMF>>).",
          "**Minage** : du matériel payé avec de l'argent sale produit des cryptos « neuves ».",
          "**NFT** : achat puis revente, ventes fictives entre complices.",
          "**Hawala** : compensation entre espèces et cryptos, sans transfert visible.",
          "**Échanges en cascade** (swaps) et monnaies privées (Monero) pour casser la traçabilité.",
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Depuis la <<src:loi-narcotrafic|loi du 13 juin 2025 contre le narcotrafic>>, la **présomption de blanchiment** (<<src:cp-324-1-1|art. 324-1-1 CP>>) s'applique aux opérations faites avec un crypto-actif à fonction d'anonymisation intégrée ou par une technique d'opacification. La même loi permet aux douaniers de saisir comptes bancaires et crypto-actifs, et rend obligatoire la confiscation des biens d'origine injustifiée (<<src:cp-321-6|art. 321-6 CP>>).",
      },
      {
        type: "p",
        text: "Le [[gafi|GAFI]] (Groupe d'action financière, l'organisme international qui fixe les normes de lutte contre le blanchiment) fixe à 1 000 € le seuil au-delà duquel une transaction n'est plus « occasionnelle ». [[tracfin|TRACFIN]], la cellule française de renseignement financier (elle reçoit les déclarations de soupçon des banques et des plateformes), dispose d'une cellule cyber qui analyse les flux sur la blockchain.",
      },
      { type: "h", text: "Les services spécialisés" },
      {
        type: "table",
        head: ["Service", "Rôle"],
        rows: [
          [
            "[[uncyber|UNCyber]] (unité nationale cyber) et le [[c3n|C3N]] (centre de lutte contre les criminalités numériques), gendarmerie",
            "Enquêtes cyber du haut du spectre ; groupe crypto : traçage, appui aux unités",
          ],
          [
            "[[cnac|CNAC]] (centre national d'assistance cyber) et [[guti|GUTI]] (guichet unique téléphonie et internet), gendarmerie",
            "Appui technique à distance ou sur place, notamment pour les actifs numériques",
          ],
          ["OFAC (police)", "Office anti-cybercriminalité, saisi pour les rançongiciels"],
          [
            "[[bl2c|BL2C]] (brigade de lutte contre la cybercriminalité, préfecture de police de Paris)",
            "Cybercriminalité à Paris, appui aux saisies d'actifs numériques",
          ],
          [
            "[[piac|PIAC]] (plateforme d'identification des avoirs criminels)",
            "Repérer les biens à saisir en France et à l'étranger ; bureau de recouvrement des avoirs, membre du réseau international [[carin|CARIN]]",
          ],
          [
            "Cyberdouane, [[onaf|ONAF]] (office national antifraude), [[dnef|DNEF]] (direction nationale d'enquêtes fiscales)",
            "Fraudes douanières et fiscales en ligne, blanchiment",
          ],
          ["Agrasc", "Gestion, vente et restitution des actifs saisis ; assistance aux enquêteurs et magistrats"],
          ["Europol, Eurojust", "Coopération européenne, liste des exchangers"],
        ],
      },
      {
        type: "p",
        text: "Les coordonnées de ces services figurent dans le guide DACG/Agrasc de saisie des actifs numériques, réservé aux enquêteurs et aux magistrats ([[dacg|DACG]] : direction des affaires criminelles et des grâces).",
      },
    ],
    quiz: [
      {
        q: "Juridiquement, un bitcoin est…",
        options: ["Une monnaie légale", "Un bien meuble incorporel", "Un titre financier"],
        answer: 1,
        why: "Bien incorporel, il est saisissable et confiscable comme un autre bien.",
      },
      {
        q: "Un PSAN enregistré en France doit-il identifier ses clients ?",
        options: ["Oui, quel que soit le montant", "Seulement au-delà de 1 000 €", "Non"],
        answer: 0,
        why: "Depuis 2021, aucune opération sans identification du client chez un [[psan|PSAN]] ; c'est aussi la règle pour les [[casp|PSCA]] agréés MiCA.",
      },
      {
        q: "Depuis 2025, des fonds passés par une crypto anonymisante (Monero, mélangeur)…",
        options: [
          "Sont présumés blanchis, sauf preuve contraire",
          "Ne peuvent plus être saisis",
          "Échappent à toute enquête",
        ],
        answer: 0,
        why: "La <<src:loi-narcotrafic|loi du 13 juin 2025>> a étendu la présomption de blanchiment de l'<<src:cp-324-1-1|article 324-1-1 CP>>.",
      },
    ],
  },
  {
    slug: "saisie",
    title: "Saisir et confisquer les cryptos",
    minutes: 10,
    summary:
      "Les trois questions avant de saisir, les trois façons de saisir, le PV de transfert, puis vente, restitution et confiscation, avec l'Agrasc.",
    sources: [
      { id: "cp-131-21" },
      { id: "cpp-saisies-speciales" },
      { id: "loi-warsmann" },
      { id: "ue-2018-1805" },
      { id: "agrasc" },
    ],
    blocks: [
      {
        type: "chiffres",
        items: [
          { value: "105 M€", label: "de cryptos saisies en 2025 (valeur au jour de la saisie)" },
          { value: "USDT", label: "actif le plus saisi en 2025, devant BTC, SOL, XRP et ETH" },
          { value: "40 %", label: "des dossiers de saisie : escroqueries (29 % : stupéfiants)" },
          { value: "2 / jour", label: "assistances de l'Agrasc aux magistrats et enquêteurs" },
        ],
      },
      {
        type: "p",
        text: "L'[[agrasc|Agrasc]] (agence de gestion et de recouvrement des avoirs saisis et confisqués) a le monopole de la gestion des actifs numériques saisis. Elle aide aussi les enquêteurs et les magistrats à préparer la saisie : **contactez-la en amont** (crypto.agrasc@agrasc.gouv.fr).",
      },
      { type: "h", text: "Trois questions avant de saisir" },
      {
        type: "cards",
        items: [
          {
            front: "Puis-je saisir ?",
            back: "La base légale : tout ce qui est confiscable est saisissable (art. 131-21 CP). La confiscation est encourue pour tout crime et tout délit puni de plus d'un an d'emprisonnement, sauf délits de presse.",
          },
          {
            front: "Pourquoi saisir ?",
            back: "Le fondement : instrument, produit ou objet, valeur, patrimoine… avec le contrôle de proportionnalité et les droits des tiers de bonne foi.",
          },
          {
            front: "Comment saisir ?",
            back: "La procédure et son auteur : ordonnance du juge, ou OPJ autorisé par le magistrat, puis transfert vers l'Agrasc.",
          },
        ],
      },
      { type: "h", text: "Les fondements (<<src:cp-131-21|art. 131-21 CP>>)" },
      {
        type: "table",
        head: ["Fondement", "Ce qui peut être saisi", "Proportionnalité"],
        rows: [
          [
            "Instrument (al. 2)",
            "Le bien qui a servi ou devait servir à l'infraction, appartenant au mis en cause ou à sa libre disposition",
            "Contrôlée",
          ],
          [
            "Produit ou objet (al. 3)",
            "Le gain tiré de l'infraction, ou ce sur quoi elle porte, en quelques mains qu'il se trouve",
            "Non",
          ],
          ["En valeur (al. 10)", "N'importe quel bien du mis en cause, à hauteur du produit estimé", "Non"],
          [
            "Élargie (al. 6)",
            "Les biens d'origine non justifiée, pour un crime ou délit puni d'au moins 5 ans ayant procuré un profit",
            "Contrôlée",
          ],
          [
            "Patrimoine (al. 7)",
            "Tout le patrimoine, pour une liste d'infractions (étendue en 2024 à la corruption et au trafic d'influence)",
            "Contrôlée",
          ],
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Au moment de la saisie, il ne faut pas une preuve certaine mais **assez d'éléments pour motiver** : établir le lien entre les faits et le bien, chiffrer le produit au minimum. Depuis la <<src:loi-warsmann|loi Warsmann>> (24 juin 2024), la confiscation est de plein droit pour les biens qui sont le produit, l'objet ou l'instrument de l'infraction.",
      },
      {
        type: "p",
        text: "La saisie se fait sur ordonnance du juge ([[jld|juge des libertés et de la détention]] ou juge d'instruction), selon les <<src:cpp-saisies-speciales|articles 706-141 et suivants du CPP>>. Par exception, l'[[opj|OPJ]] peut saisir avec l'autorisation du magistrat (<<src:cpp-706-154|art. 706-154 CPP>>) ; le juge rend ensuite une [[ordonnance-maintien|**ordonnance de maintien dans les 10 jours**]]. Depuis la <<src:loi-warsmann|loi du 24 juin 2024>>, l'[[opj|OPJ]] peut aussi saisir sur les fondements de patrimoine (al. 6 et 7), à une condition : des raisons plausibles de soupçonner que la disparition du bien est imminente (<<src:cpp-saisies-speciales|art. 706-148 CPP>>).",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Saisie de patrimoine par OPJ : démontrer le risque de disparition **avant** la saisie, par exemple dans un PV préalable au PV de saisie, et le reprendre dans l'ordonnance de maintien. Pour des cryptos, ce risque tient souvent à leur nature : un complice laissé libre peut tout transférer en quelques secondes depuis n'importe quel appareil ; sans le mis en cause, les actifs peuvent devenir inaccessibles après la perquisition. Le PV peut viser : « Vu l'article 706-148 du code de procédure pénale et les raisons plausibles de soupçonner que la disparition des biens est imminente ».",
      },
      {
        type: "note",
        tone: "attention",
        text: "Avant de saisir : vérifier que l'Agrasc peut prendre en charge l'actif (certaines cryptos « exotiques » posent problème) et que le montant dépasse **1 000 € par type d'actif**. Ne pas convertir les cryptos en euros.",
      },
      {
        type: "checklist",
        title: "Prévenir l'Agrasc avant l'opération",
        items: [
          "Numéro de parquet",
          "Tribunal judiciaire, magistrat saisi (procureur ou juge d'instruction), son courriel et son téléphone",
          "Service enquêteur, enquêteur en charge, courriel et téléphone",
          "Date prévue de l'interpellation ou de la perquisition",
          "Fondements de la saisie et type de saisie envisagé",
          "Si connus : nombre d'actifs, valeur en euros, et blockchain de chacun (par exemple ETH sur Ethereum, DAI sur Ethereum)",
        ],
      },
      {
        type: "p",
        text: "L'Agrasc indique alors la marche à suivre, transmet ses trames et, si elle prend l'actif en charge, ouvre un portefeuille et communique une **adresse de réception** pour chaque actif et chaque réseau. C'est aussi le cas pour une plateforme établie en France : l'Agrasc doit être prévenue avant, car c'est elle qui organise ensuite le transfert avec la plateforme.",
      },
      { type: "h", text: "Trois façons de saisir" },
      {
        type: "diagram",
        id: "trois-saisies",
        caption:
          "Selon l'endroit où sont les fonds : portefeuille personnel, plateforme française ou plateforme étrangère.",
      },
      { type: "h", text: "1. Transfert par les enquêteurs" },
      {
        type: "p",
        text: "C'est la voie à privilégier, quand le mis en cause coopère ou que les codes ou la phrase de récupération ont été trouvés : les enquêteurs transfèrent eux-mêmes les fonds vers l'adresse de l'Agrasc.",
      },
      { type: "diagram", id: "saisie", caption: "Les cinq étapes d'un transfert vers l'Agrasc." },
      { type: "video", id: "video-saisie", title: "Saisir par transfert vers l'Agrasc" },
      {
        type: "list",
        items: [
          "**Application de portefeuille** : codes connus, transfert direct ; sinon, coopération pour le mot de passe puis la clé privée.",
          "**Ledger, Trezor** : le code PIN est nécessaire (coopération), sauf si la phrase a été trouvée.",
          "**Phrase de récupération** trouvée : restauration du portefeuille sur un support de service, puis transfert.",
          "**Validation forte** : certaines plateformes envoient un code au téléphone ou au courriel du titulaire ; il faut y avoir accès.",
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Les frais du réseau sont prélevés : l'Agrasc reçoit un peu moins que la quantité saisie (2 BTC saisis, 2 BTC moins les frais reçus). Le PV indique les frais et la quantité réellement reçue. Les fonds vont **directement** du portefeuille du mis en cause à l'adresse de l'Agrasc, jamais par un portefeuille d'attente.",
      },
      { type: "h", text: "2. Plateforme en France" },
      {
        type: "p",
        text: "Sans coopération, si les fonds sont chez une plateforme française : réquisition pour connaître le nombre et le type d'actifs, ordonnance de saisie (ou PV d'OPJ et ordonnance de maintien), notification à la plateforme et à l'Agrasc ; la plateforme transfère ensuite à l'Agrasc. Le PV identifie le titulaire (nom, prénom, date et lieu de naissance, identifiant du compte, mail) et la plateforme confirme le gel et les montants gelés.",
      },
      { type: "h", text: "3. Plateforme à l'étranger" },
      {
        type: "p",
        text: "La réquisition reste possible pour identifier les actifs, mais le gel suit les règles de l'[[entraide|entraide pénale]], de la compétence du seul magistrat : ordonnance, puis [[certificat-gel|**certificat de gel**]] dans l'Union européenne (<<src:ue-2018-1805|règlement (UE) 2018/1805>>) ou demande d'entraide ([[entraide|DEPI]], [[commission-rogatoire|commission rogatoire]] internationale) hors de l'Union. Les biens restent gelés et gérés dans l'État d'exécution. L'Agrasc reçoit une copie.",
      },
      { type: "h", text: "Le PV de saisie avec transfert" },
      {
        type: "checklist",
        title: "Mentions du PV",
        items: [
          "Tribunal judiciaire, magistrat ayant autorisé, numéro de parquet",
          "Adresse publique du portefeuille du mis en cause et support saisi",
          "Montant et type de crypto-actif saisi, évaluation en euros",
          "Adresse de réception de l'Agrasc, montant et type reçus",
          "Identifiant (hash) de chaque transaction de transfert, heure de la blockchain",
          "Frais payés (réseau, plateforme)",
          "Captures de chaque étape : ouverture, ajout de l'adresse, retrait, validation, vérification sur un explorateur",
          "Présence constante du titulaire, mentionnée",
          "Envoi du PV et des captures à l'Agrasc",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Les fondements de la saisie n'ont pas à figurer au PV. La phrase de récupération **n'y figure jamais** : scellé fermé.",
      },
      {
        type: "p",
        text: "Dans l'ordonnance, le dispositif indique uniquement **le nombre** de crypto-actifs saisis, jamais une contre-valeur en euros : « Ordonnons la saisie pénale des XXX bitcoins détenus par XXX sur le portefeuille XXX ». L'équivalent en euros peut figurer dans la motivation, en précisant qu'il varie avec le cours.",
      },
      { type: "h", text: "Le délai de 10 jours" },
      {
        type: "table",
        head: ["Saisie par OPJ", "Les 10 jours courent à partir…"],
        rows: [
          [
            "Entre les mains d'une plateforme établie en France (<<src:cpp-706-154|art. 706-154 CPP>>)",
            "Du jour d'**envoi** du PV de saisie à la plateforme, et non du jour du transfert effectif",
          ],
          [
            "Depuis le support du mis en cause en perquisition (Ledger, MetaMask…)",
            "Du jour du PV de saisie et de transfert",
          ],
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "Sans [[ordonnance-maintien|ordonnance de maintien]] du juge des libertés et de la détention ou du juge d'instruction dans ce délai, la saisie est **caduque**. Une nouvelle saisie est alors impossible tant que les actifs, déjà transférés à l'Agrasc, n'ont pas été restitués à la personne : des difficultés juridiques et pratiques importantes. Anticiper la requête du parquet dès le jour de la saisie.",
      },
      {
        type: "checklist",
        title: "Informer l'Agrasc après le transfert",
        items: [
          "Copie du PV de saisie et de transfert signé (ou de l'ordonnance du magistrat) et, pour une saisie par OPJ, l'ordonnance de maintien",
          "Identité du mis en cause propriétaire des cryptos",
          "Support de stockage : Ledger, compte sur une plateforme (siège en France ou à l'étranger), application ou logiciel sur l'ordinateur ou le téléphone",
          "Type et nombre de cryptos (BTC, ETH, SOL…) et valeur en euros de chacune, sans conversion",
          "Nombre de portefeuilles et cryptos présentes sur chacun",
          "Remontée interne de la saisie et de l'ordonnance selon les consignes de votre direction (référents avoirs criminels de l'unité)",
        ],
      },
      { type: "h", text: "Après la saisie" },
      {
        type: "table",
        head: ["Étape", "Ce qu'il faut savoir"],
        rows: [
          [
            "Vente avant jugement",
            "Possible quand le bien n'est plus utile à la manifestation de la vérité et que sa conservation en ferait baisser la valeur (art. <<src:cpp-41-5|41-5>> et <<src:cpp-99-2|99-2>> CPP). Décision du parquet ou du juge d'instruction, recours suspensif. Première vente de bitcoins par l'Agrasc en mars 2021 : 610 BTC, environ 24 M€.",
          ],
          [
            "Affectation",
            "Des biens saisis peuvent être affectés à des services ; contacter l'Agrasc avant toute décision.",
          ],
          [
            "Restitution",
            "En nombre de cryptos, jamais en euros. Si les cryptos ont été vendues avant jugement, c'est le prix de vente qui est restitué.",
          ],
          [
            "Confiscation",
            "Le jugement indique le nombre et le type d'actifs confisqués. Les actifs sont ensuite vendus.",
          ],
          [
            "Victimes",
            "Les parties civiles sont indemnisées en priorité sur le prix de vente des biens confisqués (<<src:cpp-706-164|art. 706-164 CPP>>).",
          ],
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "**Ne jamais confisquer ni restituer « à hauteur de X € »** : le cours change et l'exécution devient impossible. Toujours un nombre d'unités d'un actif précis, par exemple 0,8 BTC et 12 000 USDT.",
      },
      {
        type: "cas",
        title: "la saisie chez le suspect",
        text: "En perquisition, le suspect accepte d'ouvrir son application Exodus : 0,52 BTC et 8 000 USDT sur Tron. Vous avez l'autorisation du parquet.",
        question: "Dans quel ordre procédez-vous ?",
        answer:
          "1. Vérifier que l'Agrasc a fourni une adresse de réception pour chaque actif et chaque réseau (BTC, et USDT sur Tron). 2. Constater les soldes (captures). 3. Enregistrer les adresses de l'Agrasc comme destinataires. 4. Vérifier qu'il reste du TRX pour payer les frais des USDT. 5. Transférer en présence constante du suspect, noter txid, heure et frais. 6. Vérifier la réception sur un explorateur. 7. Rédiger le PV avec les captures, l'envoyer à l'Agrasc ; ordonnance de maintien dans les 10 jours.",
      },
    ],
    quiz: [
      {
        q: "L'ordonnance de saisie mentionne dans son dispositif…",
        options: ["Une somme en euros", "Le nombre et le type de cryptos", "Les deux, obligatoirement"],
        answer: 1,
        why: "Le cours varie : seul un nombre d'unités permet d'exécuter la décision.",
      },
      {
        q: "Après une saisie par un OPJ, le juge rend une ordonnance de maintien dans…",
        options: ["24 heures", "10 jours", "1 mois"],
        answer: 1,
        why: "<<src:cpp-706-154|Article 706-154 CPP>> : [[ordonnance-maintien|ordonnance de maintien]] dans les dix jours, sinon la saisie est caduque.",
      },
      {
        q: "Saisie par OPJ entre les mains d'une plateforme établie en France : le délai de 10 jours court à partir…",
        options: [
          "Du transfert effectif vers l'Agrasc",
          "De l'envoi du PV de saisie à la plateforme",
          "De la réception de l'ordonnance",
        ],
        answer: 1,
        why: "C'est l'envoi du PV à la plateforme qui fait courir le délai, même si le transfert intervient plus tard.",
      },
      {
        q: "Un OPJ veut saisir tout le patrimoine (al. 7 de l'article 131-21 CP). Que doit-il établir en plus de l'autorisation du magistrat ?",
        options: [
          "Rien de plus",
          "Des raisons plausibles de soupçonner que la disparition des biens est imminente",
          "L'accord du mis en cause",
        ],
        answer: 1,
        why: "Article 706-148 CPP : condition propre aux saisies de patrimoine par OPJ, à démontrer en procédure avant la saisie.",
      },
      {
        q: "Peut-on passer les cryptos par un portefeuille de service avant de les envoyer à l'Agrasc ?",
        options: ["Oui, c'est plus sûr", "Non : transfert direct vers l'adresse de l'Agrasc"],
        answer: 1,
        why: "La traçabilité exige un transfert direct, sans portefeuille d'attente.",
      },
      {
        q: "La plateforme est établie à Malte. Pour geler le compte…",
        options: ["Une réquisition suffit", "Ordonnance du magistrat puis certificat de gel", "C'est impossible"],
        answer: 1,
        why: "Dans l'Union européenne, le <<src:ue-2018-1805|règlement (UE) 2018/1805>> : ordonnance puis [[certificat-gel|certificat de gel]] transmis à l'État d'exécution.",
      },
    ],
  },
];
