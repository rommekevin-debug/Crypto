/**
 * Cours « Les cryptomonnaies pour l'enquêteur », pour un lecteur qui part de zéro.
 * Contenu en données pour être vérifié par les tests (termes du lexique existants, réponses de quiz valides).
 *
 * Syntaxe des textes :
 *  - [[id]] ou [[id|texte]] : terme du lexique (bulle d'explication) ;
 *  - <</chemin|texte>> : lien vers une page du site ;
 *  - <<src:id|texte>> : lien vers une source officielle (src/lib/help/sources.ts) ;
 *  - **gras**.
 */
import { MORE_CHAPTERS } from "./course-more";
import type { SourceRef } from "./sources";

/** Schémas dessinés (composant src/components/cours/diagrams.tsx). */
export const BASE_DIAGRAM_IDS = [
  "registre",
  "cles",
  "utxo",
  "parcours",
  "evm",
  "melangeur",
  "gel",
  "eth-tx",
  "cex-dex",
] as const;
/** Schémas redessinés d'après les supports de formation (src/components/cours/diagrams-more.tsx). */
export const MORE_DIAGRAM_IDS = [
  "hachage",
  "asymetrique",
  "frise-btc",
  "minage",
  "halving",
  "cheminement",
  "fork",
  "arbre",
  "gas",
  "pool",
  "pont",
  "nft",
  "perquisition",
  "saisie",
  "trois-saisies",
  "blanchiment",
] as const;
/** Schémas des notions de base, ajoutés en approfondissant le cours (src/components/cours/diagrams-extra.tsx). */
export const EXTRA_DIAGRAM_IDS = [
  "banque-registre",
  "noeuds",
  "vie-tx",
  "pseudonyme",
  "contrat-jeton",
  "garde",
  "peel",
  "drainer",
] as const;
export const DIAGRAM_IDS = [...BASE_DIAGRAM_IDS, ...MORE_DIAGRAM_IDS, ...EXTRA_DIAGRAM_IDS] as const;
export type DiagramId = (typeof DIAGRAM_IDS)[number];
export type MoreDiagramId = (typeof MORE_DIAGRAM_IDS)[number];
export type ExtraDiagramId = (typeof EXTRA_DIAGRAM_IDS)[number];
/** Vidéos en schémas animés (src/components/cours/videos.tsx). */
export const VIDEO_IDS = ["video-transaction", "video-escroquerie", "video-saisie"] as const;
export type VideoId = (typeof VIDEO_IDS)[number];

export type Block =
  | { type: "p"; text: string }
  | { type: "diagram"; id: DiagramId; caption: string }
  /** Vidéo : schéma animé en plusieurs plans commentés. */
  | { type: "video"; id: VideoId; title: string }
  /** Cartes à retourner : un mot au recto, son explication au verso. */
  | { type: "cards"; items: { front: string; back: string }[] }
  /** Cas pratique : une situation, une question, la réponse à dévoiler. */
  | { type: "cas"; title: string; text: string; question: string; answer: string }
  /** Chiffres clés en grandes tuiles. */
  | { type: "chiffres"; items: { value: string; label: string }[] }
  | { type: "h"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "note"; tone: "retenir" | "terrain" | "attention"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  /** Liste à cocher (mémo de terrain), cases non enregistrées. */
  | { type: "checklist"; title: string; items: string[] };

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
  /** Sources du chapitre (supports de formation, textes) : registre src/lib/help/sources.ts. */
  sources?: SourceRef[];
}

/** Les six parties du cours (sommaire et ordre de lecture). */
export const PARTS = [
  {
    title: "Les bases",
    text: "Monnaie, registre, chiffrement, réseaux, jetons",
    tone: "primary",
    slugs: ["cryptomonnaie", "blockchain", "chiffrement", "blockchains", "jetons"],
  },
  {
    title: "Bitcoin, Ethereum et DeFi",
    text: "Minage, contrats, gas, ponts, NFT",
    tone: "probable",
    slugs: ["bitcoin", "ethereum", "defi-nft"],
  },
  {
    title: "Portefeuilles et transactions",
    text: "Clés, logiciels, lecture d'une transaction",
    tone: "hypothese",
    slugs: ["portefeuilles", "cles-adresses", "logiciels-portefeuille", "transactions"],
  },
  {
    title: "Enquêter",
    text: "Méthode, plateformes, obstacles, escroqueries, plainte, perquisition",
    tone: "out",
    slugs: ["tracage", "plateformes", "obstacles", "arnaques", "plainte", "enquete", "perquisition"],
  },
  {
    title: "Droit et saisie",
    text: "Cadre juridique, saisie et confiscation avec l'Agrasc",
    tone: "danger",
    slugs: ["cadre-juridique", "saisie"],
  },
  {
    title: "Outils et réflexes",
    text: "Explorateurs, outils, bonnes pratiques",
    tone: "in",
    slugs: ["explorateurs", "outils", "bonnes-pratiques"],
  },
] as const;

export const PART_COLOR = {
  primary: "var(--foreground)",
  probable: "var(--probable)",
  hypothese: "var(--hypothese)",
  out: "var(--out)",
  danger: "var(--destructive)",
  in: "var(--in)",
} as const;

/** Partie du cours à laquelle appartient un chapitre (numéro, titre, couleur). */
export function partOf(slug: string) {
  const i = PARTS.findIndex((p) => (p.slugs as readonly string[]).includes(slug));
  return i < 0 ? null : { index: i, title: PARTS[i].title, color: PART_COLOR[PARTS[i].tone] };
}

export const NOTE_TITLES = { retenir: "À retenir", terrain: "Sur le terrain", attention: "Attention" } as const;

const BASE_CHAPTERS: Chapter[] = [
  {
    slug: "cryptomonnaie",
    title: "Qu'est-ce qu'une cryptomonnaie ?",
    minutes: 9,
    summary:
      "Une monnaie numérique sans banque : adresses, transactions et clés, ce qui change pour l'enquêteur, et où l'argent rencontre une identité.",
    blocks: [
      {
        type: "p",
        text: "Une cryptomonnaie est une monnaie qui n'existe que sous forme numérique. Il n'y a ni pièce, ni billet, ni banque centrale qui l'émet, ni banque qui tient les comptes. Elle n'existe que comme une suite d'inscriptions dans un grand registre de comptes, recopié à l'identique sur des milliers d'ordinateurs dans le monde. Ce registre s'appelle la [[blockchain]] (le chapitre suivant explique en détail comment il fonctionne).",
      },
      {
        type: "p",
        text: "Le bitcoin, lancé en 2009, est la première. Il en existe aujourd'hui des milliers, mais le principe est toujours le même : au lieu de faire confiance à une banque pour tenir les comptes, on fait confiance à un registre que tout le monde peut vérifier et que personne ne peut modifier seul.",
      },
      {
        type: "diagram",
        id: "banque-registre",
        caption:
          "À gauche, la banque tient seule le registre et peut bloquer un virement. À droite, chaque ordinateur du réseau garde la même copie : personne ne peut bloquer ni annuler.",
      },
      {
        type: "chiffres",
        items: [
          { value: "2009", label: "naissance du bitcoin, la première cryptomonnaie" },
          { value: "24 h/24", label: "les paiements ne s'arrêtent jamais, même le week-end" },
          { value: "≈ 10 min", label: "pour envoyer des bitcoins à l'autre bout du monde" },
          { value: "0", label: "banque pour bloquer ou annuler un paiement" },
        ],
      },
      { type: "h", text: "Adresse, transaction, clé : les trois mots à connaître" },
      {
        type: "p",
        text: "**L'adresse** est l'équivalent d'un numéro de compte : une suite de lettres et de chiffres, par exemple bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq pour Bitcoin. Le registre indique, pour chaque [[adresse]], combien elle a reçu, combien elle a envoyé, et à qui. Mais contrairement à un IBAN, une adresse se crée en une seconde, gratuitement, sans donner son nom ni passer par personne. Une même personne peut en avoir des centaines.",
      },
      {
        type: "p",
        text: "**La transaction** est un paiement : une ligne ajoutée au registre qui dit « telle adresse envoie tel montant à telle autre adresse ». Une fois inscrite, une [[transaction]] y reste pour toujours et tout le monde peut la lire, en direct, depuis n'importe où.",
      },
      {
        type: "p",
        text: "**La clé** est ce qui permet de dépenser. Chaque adresse est contrôlée par un code secret, la [[cle-privee|clé privée]] : seul celui qui la détient peut signer une transaction au départ de cette adresse. On ne possède donc pas des bitcoins comme on possède des billets ; on possède **la clé** qui permet de déplacer les bitcoins inscrits à une adresse. Qui a la clé a les fonds : c'est pourquoi, en perquisition, on cherche les clés (ou la phrase de 12 ou 24 mots qui permet de les retrouver).",
      },
      { type: "h", text: "Ce qui change par rapport à un compte bancaire" },
      {
        type: "table",
        head: ["", "Compte bancaire", "Cryptomonnaie"],
        rows: [
          ["Qui tient le compte ?", "La banque", "Personne : le registre est partagé"],
          ["Ouvrir un compte", "Pièce d'identité, justificatifs", "Une seconde, sans rien demander à personne"],
          ["Identité du titulaire", "Connue de la banque", "Inconnue : on ne voit qu'une adresse"],
          ["Qui voit les opérations ?", "La banque (réquisition)", "Tout le monde, en direct"],
          ["Annuler un virement", "Parfois possible", "Impossible"],
          ["Bloquer le compte", "La banque, sur décision", "Personne (sauf pour certains jetons, voir plus loin)"],
          ["Frontières", "Virements contrôlés", "Aucune : envoi mondial en minutes"],
        ],
      },
      {
        type: "p",
        text: "Pourquoi un paiement ne peut-il pas être annulé ? Parce qu'il n'y a personne à qui le demander. La seule façon de récupérer des fonds envoyés est que le détenteur de l'adresse qui les a reçus les renvoie, de gré ou de force (saisie). C'est aussi pour cela que les escrocs aiment les cryptos : une fois l'argent parti, la victime n'a aucun recours technique.",
      },
      {
        type: "p",
        text: "C'est le grand paradoxe pour l'enquêteur : **on voit tout l'argent, mais on ne sait pas à qui il appartient**. Le travail consiste à suivre les fonds jusqu'à un point où une identité est connue.",
      },
      { type: "h", text: "Où l'argent rencontre une identité" },
      {
        type: "p",
        text: "Pour acheter des cryptos avec des euros, ou les revendre contre des euros, presque tout le monde passe par une [[plateforme]] d'échange : une entreprise comme Coinbase, Binance ou Kraken, qui fonctionne comme un bureau de change en ligne. La loi l'oblige à vérifier l'identité de ses clients avant de les laisser acheter ou vendre (c'est le « [[kyc|KYC]] », pour Know Your Customer : pièce d'identité, selfie, IBAN). Elle garde ces informations et répond aux réquisitions.",
      },
      {
        type: "p",
        text: "Les plateformes sont donc les portes d'entrée et de sortie entre l'euro et les cryptos. Un escroc peut faire circuler les fonds d'adresse en adresse aussi longtemps qu'il veut ; tôt ou tard, s'il veut dépenser l'argent, il doit le convertir, et c'est souvent là qu'il se fait identifier.",
      },
      { type: "h", text: "La valeur" },
      {
        type: "p",
        text: "Une cryptomonnaie n'a pas de prix officiel. Son cours est fixé, à chaque instant, par ce que les acheteurs et les vendeurs acceptent de payer sur les plateformes. Il varie beaucoup : parfois de 10 % dans la journée. Un même nombre de bitcoins peut valoir 20 000 € une année et 80 000 € la suivante. Il faut donc toujours dater une [[valeur-euros|valeur en euros]] : Kryptoflux affiche une estimation au cours du jour de la transaction.",
      },
      {
        type: "p",
        text: "Pour échapper à ces variations, certaines cryptos sont conçues pour garder une valeur fixe, en général 1 dollar : ce sont les [[stablecoin|stablecoins]] (« monnaies stables »). Une société les émet et promet de détenir, en réserve, l'équivalent en dollars. Les deux principaux sont l'[[usdt|USDT]], émis par la société Tether, et l'USDC, émis par Circle. Ce sont aujourd'hui les cryptos les plus utilisées dans les escroqueries, et une bonne nouvelle pour les enquêteurs : comme ils ont un émetteur, celui-ci peut **geler** des fonds (chapitre <</cours/jetons|Jetons et stablecoins>>).",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Une cryptomonnaie, c'est un registre public : chaque paiement y est visible et définitif. L'anonymat n'est pas dans le registre, il est dans l'absence de nom derrière les adresses. On ne possède pas des cryptos, on possède les clés qui permettent de les dépenser.",
      },
      {
        type: "cas",
        title: "le premier réflexe",
        text: "Une victime raconte avoir acheté 5 000 € de bitcoins sur une plateforme française, puis les avoir envoyés à un « conseiller » rencontré en ligne. Elle n'a qu'une capture d'écran de l'envoi.",
        question: "Qu'est-ce qui, sur cette capture, permet de commencer l'enquête ?",
        answer:
          "L'**adresse destinataire** et, si elle figure, l'**identifiant de transaction** (txid). Avec l'un des deux, tout le parcours des fonds devient lisible dans le registre public. La plateforme française de la victime pourra aussi confirmer l'envoi par réquisition.",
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
        q: "Que faut-il détenir pour pouvoir dépenser les bitcoins d'une adresse ?",
        options: [
          "Le nom du titulaire",
          "La clé privée de l'adresse (ou la phrase qui permet de la retrouver)",
          "Le numéro de l'adresse",
        ],
        answer: 1,
        why: "L'adresse est publique ; seule la clé privée permet de signer un paiement. Qui a la clé a les fonds.",
      },
      {
        q: "La victime a payé par erreur : peut-on annuler la transaction ?",
        options: [
          "Oui, en contactant le réseau Bitcoin",
          "Non, une transaction confirmée est définitive",
          "Oui, sous 48 heures",
        ],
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
    minutes: 12,
    summary:
      "Le registre partagé, les nœuds, les blocs enchaînés, qui les écrit, la vie d'une transaction, et ce qu'on peut y lire.",
    blocks: [
      {
        type: "p",
        text: "Sans banque, qui tient les comptes ? La réponse de Bitcoin, reprise par toutes les cryptomonnaies, tient en une idée : **tout le monde tient le même cahier de comptes**. Ce cahier, c'est la [[blockchain]]. Il contient toutes les opérations depuis le premier jour, dans l'ordre, et il est recopié à l'identique sur des milliers d'ordinateurs à travers le monde.",
      },
      { type: "h", text: "Un registre, des milliers de copies" },
      {
        type: "p",
        text: "Chaque ordinateur qui garde une copie complète du registre s'appelle un [[noeud|nœud]]. N'importe qui peut en installer un, gratuitement, chez soi. Un nœud ne fait confiance à personne : il reçoit les nouvelles opérations, les vérifie lui-même (le payeur avait-il bien ces fonds ? la signature est-elle valable ?) et refuse tout ce qui ne respecte pas les règles.",
      },
      {
        type: "p",
        text: "C'est ce qui rend le registre si solide : pour falsifier une opération, il ne suffit pas de modifier sa propre copie ; les autres nœuds la compareraient à la leur et la rejetteraient. Il n'y a ni serveur central à pirater, ni directeur à convaincre, ni bouton « annuler ».",
      },
      {
        type: "diagram",
        id: "noeuds",
        caption:
          "Chaque nœud vérifie lui-même les blocs : une copie modifiée ne correspond plus à celle des autres et elle est rejetée.",
      },
      { type: "h", text: "Des pages appelées « blocs »" },
      {
        type: "p",
        text: "Les opérations ne sont pas inscrites une par une, mais par pages. Chaque page s'appelle un [[bloc]]. Un bloc Bitcoin réunit en général plusieurs milliers de transactions ; il porte aussi un numéro (sa « hauteur » : le bloc 800 000 est le 800 000e après le premier), une date et une heure.",
      },
      {
        type: "p",
        text: "Surtout, chaque bloc porte **l'empreinte du bloc précédent**. Une empreinte (on dit aussi « [[hachage]] ») est un code d'une soixantaine de caractères calculé à partir de tout le contenu d'un bloc. Le calcul a une propriété précieuse : si une seule virgule du bloc change, l'empreinte devient complètement différente. Les blocs sont donc accrochés les uns aux autres comme les maillons d'une chaîne, d'où le nom « block-chain », chaîne de blocs.",
      },
      {
        type: "diagram",
        id: "registre",
        caption: "Des blocs enchaînés : chacun porte l'empreinte du précédent, ce qui rend le registre infalsifiable.",
      },
      {
        type: "p",
        text: "Conséquence : modifier une transaction ancienne changerait l'empreinte de son bloc ; le bloc suivant ne « tiendrait » plus, ni le suivant, et ainsi de suite jusqu'au dernier. Il faudrait refaire toute la suite de la chaîne, plus vite que le reste du réseau qui continue d'avancer. En pratique, c'est impossible : **ce qui est inscrit reste inscrit**, et c'est une bonne nouvelle pour l'enquêteur. Les traces ne s'effacent pas.",
      },
      {
        type: "chiffres",
        items: [
          { value: "10 min", label: "en moyenne entre deux blocs Bitcoin" },
          { value: "2 min 30", label: "un bloc Litecoin" },
          { value: "12 s", label: "un bloc Ethereum" },
          { value: "3 s", label: "un bloc Tron" },
        ],
      },
      { type: "h", text: "Qui écrit la page suivante ?" },
      {
        type: "p",
        text: "Il faut bien que quelqu'un rassemble les transactions en attente et écrive le bloc suivant. Si n'importe qui pouvait le faire à tout moment, chacun écrirait sa version. Chaque blockchain a donc une règle, appelée « mécanisme de consensus », pour désigner qui écrit la prochaine page. Il en existe deux grandes familles.",
      },
      {
        type: "list",
        items: [
          "**La preuve de travail** ([[pow|PoW]], Bitcoin et Litecoin) : des ordinateurs spécialisés, les mineurs, font une course de calcul (trouver par essais successifs un nombre qui donne au bloc une empreinte d'un format exigé). Le premier qui trouve écrit le bloc et touche une récompense en monnaie neuve, plus les frais des transactions. Tricher demanderait plus de puissance de calcul que tout le reste du réseau réuni : c'est ce qui protège le registre. On appelle cela le [[minage]].",
          "**La preuve d'enjeu** ([[pos|PoS]], Ethereum et la plupart des réseaux récents) : pas de course de calcul. Des [[validateur|validateurs]] bloquent de la monnaie en garantie (32 ETH sur Ethereum) ; le réseau en tire un au sort pour proposer chaque bloc, les autres vérifient. Celui qui triche perd une partie de sa mise.",
        ],
      },
      {
        type: "table",
        head: ["", "Preuve de travail (PoW)", "Preuve d'enjeu (PoS)"],
        rows: [
          ["Blockchains", "Bitcoin, Litecoin", "Ethereum (et la plupart des réseaux récents)"],
          ["Qui ajoute les blocs ?", "Les mineurs, par une course de calcul", "Les validateurs, tirés au sort"],
          ["Ce qu'ils engagent", "De l'électricité et des machines", "De la monnaie bloquée en garantie"],
          ["Leur rémunération", "Monnaie neuve + frais", "Récompenses + frais"],
        ],
      },
      {
        type: "p",
        text: "Pour l'enquêteur, la différence compte peu : dans les deux cas, une transaction inscrite dans un bloc est publique et définitive. Elle compte surtout pour comprendre ce qu'on saisit parfois en perquisition (des machines de minage, ou des fonds bloqués en garantie, appelés [[staking]]).",
      },
      { type: "h", text: "La vie d'une transaction" },
      {
        type: "p",
        text: "Quand quelqu'un « envoie » des cryptos, voici ce qui se passe réellement :",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "**Il signe** : son logiciel rédige l'ordre (« telle adresse envoie tel montant à telle adresse ») et le signe avec la clé secrète qui contrôle les fonds. Sans cette clé, aucun ordre n'est accepté.",
          "**Il diffuse** : l'ordre signé est envoyé à quelques nœuds, qui le relaient aux autres. En quelques secondes, tout le réseau le connaît.",
          "**La transaction attend** : elle patiente dans la [[mempool]], la « salle d'attente » des transactions non encore inscrites. Elle y est déjà visible par tous, avec la mention « en attente » ou « non confirmée ».",
          "**Elle entre dans un bloc** : un mineur ou un validateur la choisit (il prend en priorité celles qui paient le plus de [[frais]]) et l'inscrit dans le bloc suivant. Elle a alors **une** [[confirmation|confirmation]].",
          "**Les confirmations s'accumulent** : chaque nouveau bloc posé par-dessus ajoute une confirmation. Plus il y en a, plus la transaction est impossible à défaire. Les plateformes attendent en général plusieurs confirmations avant de créditer un client.",
        ],
      },
      {
        type: "diagram",
        id: "vie-tx",
        caption:
          "Signée, diffusée, en attente dans la mempool, puis inscrite dans un bloc : chaque bloc suivant ajoute une confirmation.",
      },
      {
        type: "p",
        text: "Chaque transaction reçoit un identifiant unique, le [[txid]] : une suite de 64 caractères qui permet de la retrouver sans ambiguïté. Avec un txid, on retrouve l'expéditeur, le destinataire, le montant, les frais, le bloc et l'heure.",
      },
      { type: "h", text: "Le temps : toujours en UTC" },
      {
        type: "p",
        text: "La blockchain date chaque bloc en temps universel ([[utc|UTC]]), l'heure de référence internationale, sans heure d'été. En hiver, l'heure française est UTC + 1, en été UTC + 2. Une victime qui dit « j'ai payé à 15 h » en juillet cherche donc une transaction vers 13 h UTC.",
      },
      {
        type: "p",
        text: "Attention aussi à la différence entre l'heure du clic et l'heure du bloc : la transaction n'est datée qu'au moment où elle entre dans un bloc. Sur Bitcoin, si les frais payés étaient bas, cela peut prendre de quelques minutes à plusieurs heures. Cherchez donc un peu après l'heure indiquée par la victime, jamais avant.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Notez toujours les heures en UTC dans vos procès-verbaux, en précisant « UTC ». C'est l'heure qui fait foi sur la blockchain et chez les plateformes étrangères.",
      },
      { type: "h", text: "Ce qu'on lit, ce qu'on ne lit pas" },
      {
        type: "table",
        head: ["Visible par tous", "Invisible"],
        rows: [
          ["Les adresses d'envoi et de réception", "Le nom de la personne derrière une adresse"],
          ["Le montant exact, au plus petit centième de centime", "L'adresse IP, le téléphone, l'appareil utilisé"],
          ["La date et l'heure du bloc (UTC)", "Le motif du paiement (aucun libellé)"],
          ["Les frais payés", "Ce qui se passe à l'intérieur d'une plateforme"],
          ["Tout l'historique de chaque adresse", "Les clés secrètes"],
        ],
      },
      {
        type: "p",
        text: "On dit que la blockchain est **pseudonyme**, pas anonyme : chacun agit sous un pseudonyme (son adresse), mais ce pseudonyme garde tout son passé. Il suffit qu'une seule adresse soit rattachée à une personne (par une réquisition à une plateforme, une saisie, une déclaration, une publication sur un réseau social) pour que tout ce qu'elle a fait devienne lisible, et souvent celui de ses autres adresses.",
      },
      {
        type: "diagram",
        id: "pseudonyme",
        caption:
          "On ne voit que des adresses ; dès que l'une d'elles mène à une plateforme qui connaît son client, la chaîne entière prend un nom.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "La blockchain est un registre public, recopié partout, organisé en blocs enchaînés : ce qui y est inscrit est visible par tous et ne s'efface jamais. Ce qui manque, ce sont les noms. Le travail d'enquête consiste à les retrouver, aux endroits où l'argent touche le monde réel.",
      },
      { type: "h", text: "Lire la blockchain : les explorateurs" },
      {
        type: "p",
        text: "Pas besoin d'installer un nœud pour lire le registre. Un [[explorateur]] est un site web gratuit qui l'affiche de façon lisible : on y colle une adresse, un txid ou un numéro de bloc, et il montre le solde, l'historique et le détail de chaque transaction. Exemples : mempool.space pour Bitcoin, Blockscout ou Etherscan pour Ethereum, Tronscan pour Tron. Kryptoflux interroge ces sources pour vous, garde la trace de chaque consultation et met les résultats en forme.",
      },
      {
        type: "cas",
        title: "« la transaction est en attente »",
        text: "Une victime vous montre son application : l'envoi de 0,05 BTC vers l'adresse de l'escroc est affiché « en attente » depuis vingt minutes. Elle vous demande si elle peut encore l'annuler.",
        question: "Que lui répondez-vous, et que vérifiez-vous ?",
        answer:
          "La transaction est signée et diffusée : elle attend dans la mempool. Personne ne peut l'annuler à sa place ; elle sera presque certainement inscrite dans un des prochains blocs. Certains portefeuilles permettent de la remplacer par une autre en payant plus de frais, mais c'est technique et rarement possible pour une victime. Notez l'**adresse destinataire** et le **txid**, vérifiez sur un explorateur qu'elle passe en « confirmée », et relevez l'heure du bloc en **UTC**.",
      },
    ],
    quiz: [
      {
        q: "Une victime a payé à 21 h 30 (heure de Paris) le 15 janvier. Quelle heure chercher sur la blockchain ?",
        options: ["21 h 30 UTC", "20 h 30 UTC", "19 h 30 UTC"],
        answer: 1,
        why: "En hiver, Paris = UTC + 1 : on retire une heure. Puis on cherche un peu après, car la transaction est datée à son entrée dans un bloc.",
      },
      {
        q: "Que signifie « 0 confirmation » ?",
        options: [
          "La transaction a échoué",
          "La transaction n'est pas encore dans un bloc",
          "La transaction est annulée",
        ],
        answer: 1,
        why: "Elle attend dans la mempool ; elle sera en général incluse dans un des prochains blocs.",
      },
      {
        q: "Pourquoi est-il impossible de modifier une transaction ancienne ?",
        options: [
          "Parce qu'un juge doit l'autoriser",
          "Parce que son bloc changerait d'empreinte et casserait toute la suite de la chaîne, que les autres nœuds rejetteraient",
          "Parce que les transactions anciennes sont effacées",
        ],
        answer: 1,
        why: "Chaque bloc porte l'empreinte du précédent : modifier un bloc obligerait à refaire tous les suivants, plus vite que tout le réseau.",
      },
      {
        q: "Pourquoi dit-on que la blockchain est « pseudonyme » ?",
        options: [
          "Les noms sont cachés mais déchiffrables",
          "On voit des adresses, pas des identités, mais chaque adresse garde tout son historique",
          "Les montants sont masqués",
        ],
        answer: 1,
        why: "Une adresse est un pseudonyme : dès qu'elle est rattachée à une personne, tout son passé devient lisible.",
      },
      {
        q: "Une transaction est « dans la mempool ». Cela signifie…",
        options: [
          "Qu'elle est définitive",
          "Qu'elle attend d'être incluse dans un bloc",
          "Qu'elle a été bloquée par la police",
        ],
        answer: 1,
        why: "La mempool est la salle d'attente : la transaction est visible mais n'a encore aucune confirmation.",
      },
    ],
  },
  {
    slug: "blockchains",
    title: "Les principales blockchains",
    minutes: 9,
    summary:
      "Bitcoin et ses copies, Ethereum et ses réseaux compatibles, Tron, Solana, XRP, TON, Monero et Zcash : reconnaître chacune.",
    blocks: [
      {
        type: "p",
        text: "Il existe des milliers de cryptomonnaies, mais une poignée de blockchains concentre l'essentiel des affaires. Chacune est un registre séparé, avec ses propres règles, sa propre monnaie et son propre format d'adresse. Des fonds ne passent jamais « tout seuls » d'une blockchain à une autre : il faut un intermédiaire (une plateforme, un service d'échange ou un pont, vus plus loin).",
      },
      {
        type: "p",
        text: "Reconnaître la blockchain d'une adresse est donc le premier geste : on ne cherche pas une adresse Tron sur un explorateur Bitcoin. Le format suffit presque toujours. Kryptoflux le reconnaît automatiquement quand vous collez une adresse, et vérifie sa **somme de contrôle** : les derniers caractères d'une adresse sont calculés à partir des autres, si bien qu'une faute de frappe est presque toujours détectée.",
      },
      {
        type: "table",
        head: ["Blockchain", "Monnaie", "Adresses", "Ce qu'il faut savoir"],
        rows: [
          [
            "Bitcoin",
            "BTC",
            "1…, 3…, bc1q…, bc1p…",
            "La plus ancienne (2009). Rançongiciels, sextorsion, marchés du [[darknet]].",
          ],
          ["Ethereum", "ETH", "0x + 40 caractères", "Héberge des jetons (USDT, USDC…) et des contrats."],
          [
            "Base, Arbitrum, Optimism, Polygon, Avalanche, BNB Chain",
            "ETH, [[pol|POL]], AVAX ou BNB",
            "0x… (même format)",
            "Réseaux « compatibles Ethereum » : une même adresse peut exister sur chacun.",
          ],
          ["Tron", "TRX", "T + 33 caractères", "Frais très bas : réseau favori pour l'USDT des escroqueries."],
          [
            "[[solana|Solana]]",
            "SOL",
            "32 à 44 caractères (lettres et chiffres)",
            "Jetons spéculatifs (« memecoins ») et leurs arnaques ; USDT et USDC aussi, gelables par l'émetteur.",
          ],
          [
            "XRP Ledger",
            "XRP",
            "r… (25 à 35 caractères) ou X…",
            "Plateformes : une seule adresse pour tous les clients, reconnus au tag de destination.",
          ],
          [
            "TON",
            "TON",
            "EQ… ou UQ…, 48 caractères",
            "Lié à Telegram ; USDT aussi. Les paiements portent souvent un commentaire.",
          ],
          [
            "Litecoin, Dogecoin, Bitcoin Cash",
            "LTC, DOGE, BCH",
            "L…, M…, ltc1… · D… · q… (bitcoincash:q…)",
            "Copies de Bitcoin : se tracent de la même façon.",
          ],
          ["Monero", "XMR", "4… ou 8…, 95 caractères", "Conçue pour être intraçable : montants et adresses cachés."],
          [
            "Zcash",
            "ZEC",
            "t1…, t3… · zs1…, u1…",
            "Adresses transparentes traçables ; adresses blindées cachées, comme Monero.",
          ],
          ["Pirate Chain", "ARRR", "zs1… (même format que Zcash)", "Entièrement blindée : rien n'est traçable."],
        ],
      },
      { type: "h", text: "Bitcoin" },
      {
        type: "p",
        text: "Bitcoin ne sert qu'à une chose : transférer des bitcoins. Pas de jetons, pas de programmes complexes. Son registre ne tient pas de « soldes » par adresse : il suit des « pièces » reçues puis dépensées (le chapitre <</cours/transactions|Lire une transaction>> explique ce modèle, essentiel pour suivre les fonds). Le préfixe de l'adresse indique sa génération : **1…** pour les plus anciennes, **3…** pour des adresses à conditions particulières (par exemple plusieurs signatures exigées), **bc1q…** pour le format moderne (SegWit, frais réduits) et **bc1p…** pour le plus récent (Taproot). Toutes désignent le même réseau.",
      },
      { type: "h", text: "Ethereum et les réseaux compatibles" },
      {
        type: "p",
        text: "Ethereum, lancé en 2015, est une blockchain « programmable » : on peut y déposer des programmes, appelés contrats, qui créent des jetons (USDT, USDC…) ou des services (échanges, prêts). Ici, le registre tient un solde par adresse, comme un compte. Une adresse Ethereum commence toujours par 0x suivi de 40 caractères (chiffres et lettres de a à f).",
      },
      {
        type: "p",
        text: "D'autres réseaux ont repris exactement la même technique : BNB Chain (créée par Binance), Polygon, Avalanche, et des réseaux dits de « seconde couche » comme Base (créé par Coinbase), Arbitrum ou Optimism, qui traitent les transactions à part, pour moins cher, et inscrivent régulièrement un résumé sur Ethereum. Tous utilisent le même format d'adresse. Conséquence importante : **une adresse 0x… n'indique pas son réseau**. La même suite de caractères, contrôlée par la même clé, peut avoir des fonds sur Ethereum, Base, Arbitrum, Optimism, Polygon, Avalanche, BNB Chain et d'autres, avec des historiques différents sur chacun. Sur une fiche Ethereum, Kryptoflux propose de basculer vers les autres réseaux : vérifiez-les tous ([[reseau-evm]]).",
      },
      {
        type: "diagram",
        id: "evm",
        caption: "La même adresse 0x… peut détenir des fonds différents sur chaque réseau compatible Ethereum.",
      },
      { type: "h", text: "Tron" },
      {
        type: "p",
        text: "Tron fonctionne sur le même principe qu'Ethereum (contrats et jetons) avec des adresses qui commencent par T. Ses frais sont très bas (payés en TRX, sa monnaie, et réduits pour qui en a bloqué en garantie). C'est pourquoi l'USDT circule massivement sur Tron : c'est aujourd'hui l'un des réseaux les plus fréquents dans les escroqueries à l'investissement et le blanchiment par stablecoins. Bonne nouvelle : l'USDT sur Tron peut être gelé par Tether (chapitre suivant).",
      },
      { type: "h", text: "Solana, Litecoin et les copies de Bitcoin" },
      {
        type: "p",
        text: "[[solana|Solana]] est un réseau très rapide et peu cher, connu pour ses « memecoins », des jetons créés en quelques clics, souvent à des fins spéculatives, et pour les arnaques qui les accompagnent. Ses adresses sont des suites de 32 à 44 lettres et chiffres, sans préfixe. Litecoin, créé en 2011, est une copie de Bitcoin avec des blocs quatre fois plus rapides ; il se trace exactement de la même façon.",
      },
      {
        type: "p",
        text: "Dogecoin (adresses D…), né en 2013 d'une plaisanterie, et Bitcoin Cash, séparé de Bitcoin en 2017, fonctionnent aussi comme Bitcoin. Une adresse Bitcoin Cash s'écrit q… ou p…, souvent précédée de « bitcoincash: ». Son ancien format 1… existe encore et ressemble trait pour trait à une adresse Bitcoin : collez-la précédée de « bitcoincash: » pour la chercher sur le bon réseau.",
      },
      { type: "h", text: "XRP et TON" },
      {
        type: "p",
        text: "Sur le XRP Ledger, les adresses commencent par r. Une plateforme y reçoit souvent tous ses clients sur une seule adresse et les reconnaît au **tag de destination**, un numéro joint au paiement : notez-le, c'est lui qui désigne le client dans la [[requisition|réquisition]]. Kryptoflux l'affiche sous chaque paiement. Une adresse au format X… réunit l'adresse et le tag : Kryptoflux la convertit.",
      },
      {
        type: "p",
        text: "TON est le réseau lié à la messagerie Telegram, qui y intègre un portefeuille. Ses adresses comptent 48 caractères et commencent par EQ… ou UQ… : deux écritures du même compte, que Kryptoflux ramène à une seule. L'USDT y circule aussi. Les paiements portent souvent un commentaire, qui joue le même rôle que le tag XRP pour les plateformes : Kryptoflux l'affiche.",
      },
      { type: "h", text: "Monero et les monnaies privées" },
      {
        type: "p",
        text: "[[monero|Monero]] a été conçue pour l'anonymat. Trois techniques s'y combinent : chaque paiement part d'un groupe de pièces dont une seule est la vraie (on ne sait pas laquelle) ; chaque paiement arrive sur une adresse à usage unique, différente de l'adresse publiée ; et les montants sont masqués. Résultat : on ne voit ni l'expéditeur, ni le destinataire, ni le montant.",
      },
      {
        type: "p",
        text: "On ne trace donc pas les fonds sur la blockchain Monero : on travaille sur les points d'entrée et de sortie (plateforme où des euros, des bitcoins ou des USDT ont été changés en Monero, ou l'inverse) et sur le matériel saisi. Un portefeuille Monero saisi, ou sa « clé de visualisation » (qui permet de voir les paiements reçus sans pouvoir les dépenser), révèle son historique. De nombreuses plateformes régulées ont cessé de proposer Monero.",
      },
      {
        type: "p",
        text: "Zcash est mixte. Ses adresses **transparentes** (t1…, t3…) se suivent comme Bitcoin, et Kryptoflux les lit. Ses adresses **blindées** (zs1…, u1…) cachent l'expéditeur, le destinataire et le montant, comme Monero : on voit seulement l'argent entrer dans la partie blindée ou en sortir, ce que Kryptoflux signale sous le paiement. Pirate Chain (ARRR) est entièrement blindée et utilise le même format zs1… : Kryptoflux reconnaît ces adresses, sans pouvoir les suivre.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Une adresse Ethereum et une adresse Tron peuvent désigner la même personne, mais rien ne les relie sur la blockchain. Ne fusionnez jamais deux réseaux sans élément d'enquête.",
      },
      {
        type: "cas",
        title: "quel réseau ?",
        text: "Le message d'un escroc indique : « Envoyez les USDT à TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE ».",
        question: "Sur quelle blockchain chercher ?",
        answer:
          "L'adresse commence par **T** et compte 34 caractères : c'est **Tron**. Les USDT sont donc des [[trc20|USDT TRC-20]]. Collez-la dans la <</recherche|recherche>> : Kryptoflux le reconnaît automatiquement.",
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
      {
        q: "Une victime a payé en XRP vers l'adresse d'une plateforme, avec un tag de destination. Que noter pour la réquisition ?",
        options: ["L'adresse seule", "L'adresse et le tag de destination", "Le tag seul"],
        answer: 1,
        why: "L'adresse est partagée par tous les clients de la plateforme ; le tag désigne le client.",
      },
    ],
  },
  {
    slug: "jetons",
    title: "Jetons et stablecoins (USDT, USDC)",
    minutes: 9,
    summary: "Des « monnaies dans la monnaie », émises par des sociétés qui peuvent les geler.",
    blocks: [
      {
        type: "p",
        text: "Sur Ethereum, Tron et les réseaux compatibles, il n'y a pas que la monnaie du réseau (ETH, TRX…). N'importe qui peut y créer sa propre « monnaie dans la monnaie » : un [[jeton]] (token en anglais). Il en existe des centaines de milliers ; quelques-uns, comme l'USDT, pèsent des dizaines de milliards de dollars.",
      },
      { type: "h", text: "Un jeton, c'est un contrat" },
      {
        type: "p",
        text: "Pour créer un jeton, on dépose sur la blockchain un [[contrat]] (« smart contract ») : un petit programme qui a sa propre adresse et qui s'exécute tout seul, exactement comme il a été écrit, chaque fois qu'on l'appelle. Le contrat d'un jeton tient un registre très simple : une liste d'adresses avec, en face, le nombre de jetons de chacune.",
      },
      {
        type: "p",
        text: "Le jeton n'est donc pas « dans » le portefeuille de son détenteur : c'est une ligne dans le registre du contrat. Envoyer 100 USDT, c'est demander au contrat USDT de retirer 100 à une ligne et d'ajouter 100 à une autre. Le contrat vérifie que la demande est bien signée par le détenteur, puis met à jour les deux lignes.",
      },
      {
        type: "diagram",
        id: "contrat-jeton",
        caption:
          "Le contrat USDT tient le registre des soldes ; envoyer, c'est lui demander de modifier deux lignes. Tether peut inscrire une adresse sur la liste noire : ses jetons ne bougent plus.",
      },
      {
        type: "p",
        text: "Pour que tous les portefeuilles et toutes les plateformes sachent lire tous les jetons, les contrats suivent des modèles communs : [[erc20|ERC-20]] sur Ethereum et les réseaux compatibles, [[trc20|TRC-20]] sur Tron. C'est pour cela qu'on parle d'« USDT ERC-20 » ou d'« USDT TRC-20 » : le même jeton, émis sur deux blockchains différentes, qui ne communiquent pas entre elles.",
      },
      { type: "h", text: "Les stablecoins" },
      {
        type: "p",
        text: "Les jetons les plus importants sont les [[stablecoin|stablecoins]], conçus pour valoir toujours environ 1 dollar : [[usdt|USDT]], émis par la société Tether, et [[usdc|USDC]], émis par la société Circle. Le principe : quand un client important remet des dollars à l'émetteur, celui-ci crée la même quantité de jetons ; quand on lui rend des jetons, il les détruit et rend les dollars. L'émetteur garde des réserves (trésorerie, bons du Trésor américain) censées couvrir tous les jetons en circulation.",
      },
      {
        type: "p",
        text: "Les stablecoins combinent ce que les escrocs recherchent : la stabilité du dollar, la rapidité et l'absence de frontières des cryptos. Ils sont devenus le moyen de paiement dominant des escroqueries à l'investissement et du blanchiment. USDT sur Tron et sur Ethereum sont les plus fréquents.",
      },
      { type: "h", text: "Le gel : une chance pour les victimes" },
      {
        type: "p",
        text: "Contrairement au bitcoin, qui n'a ni émetteur ni propriétaire, l'USDT et l'USDC ont une société derrière eux, et leur contrat contient une fonction de **liste noire** : l'émetteur peut y inscrire une adresse, et les jetons qui s'y trouvent ne peuvent plus bouger. Tether et Circle le font sur demande des autorités. Le gel ne rend pas l'argent à la victime, mais il l'immobilise en attendant une décision de justice.",
      },
      {
        type: "diagram",
        id: "gel",
        caption: "L'émetteur d'un stablecoin peut bloquer une adresse : les jetons qui s'y trouvent ne bougent plus.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Si des USDT de la victime dorment encore sur une adresse, la demande de gel est urgente : ils peuvent partir à tout moment. La page <</requisition|Réquisition>> prépare un projet de demande.",
      },
      { type: "h", text: "Les frais : payés dans la monnaie du réseau" },
      {
        type: "p",
        text: "Pour envoyer un jeton, il faut payer des [[frais]] au réseau, et ils se paient **dans la monnaie du réseau**, pas en jetons : en ETH sur Ethereum, en TRX sur Tron. Une adresse qui ne détient que des USDT, sans un peu d'ETH ou de TRX, ne peut donc pas les envoyer.",
      },
      {
        type: "p",
        text: "C'est une piste d'enquête : une adresse qui reçoit un petit montant de TRX juste avant de vider ses USDT a souvent été « rechargée » par quelqu'un qui la contrôle, ou par un complice. L'adresse qui a envoyé ces TRX mérite d'être examinée.",
      },
      {
        type: "note",
        tone: "attention",
        text: "N'importe qui peut créer un faux jeton nommé « USDT », avec le même logo. Seul compte le contrat officiel, identifié par son adresse. Les escrocs envoient parfois de faux USDT à leurs victimes pour leur faire croire à des gains. Kryptoflux ne valorise en euros que les contrats officiels.",
      },
      { type: "h", text: "Contrats, gas et finance décentralisée" },
      {
        type: "p",
        text: "Les contrats ne servent pas qu'aux jetons : ils font fonctionner des services entiers, sans société ni guichet. La machine qui les exécute sur Ethereum s'appelle l'EVM (Ethereum Virtual Machine) ; les réseaux qui reprennent cette machine (Base, Arbitrum, Polygon, BNB Chain…) sont dits « compatibles EVM » : c'est pour cela que la même adresse 0x… existe sur tous ([[reseau-evm]]).",
      },
      {
        type: "p",
        text: "Chaque opération demandée à un contrat consomme une quantité de calcul mesurée en [[gas|gas]] : un simple envoi en consomme peu, un échange de jetons beaucoup plus. Le prix se paie dans la monnaie du réseau. L'ensemble de ces services s'appelle la finance décentralisée, ou [[defi|DeFi]] :",
      },
      {
        type: "list",
        items: [
          "[[swap|Swap]] : échanger directement un jeton contre un autre (ex. ETH → USDC) sur un service comme Uniswap, sans compte ni vérification d'identité. Le contrat fait l'échange instantanément.",
          "[[pool-liquidite|Pool de liquidité]] : réserve de deux jetons déposée dans un contrat par des particuliers, qui rend les swaps possibles ; les déposants touchent une part des frais.",
          "[[staking|Staking]] : immobiliser des fonds dans un contrat pour toucher une rémunération. Ils sortent du solde visible mais restent la propriété du déposant.",
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "Des fonds qui « disparaissent » d'une adresse sans aller vers une autre personne ont peut-être été placés dans la DeFi (pool, staking, prêt). Ils ne figurent plus dans le solde mais restent au suspect : un outil comme DeBank affiche ces positions (voir le chapitre <</cours/explorateurs|Explorateurs et outils d'analyse>>).",
      },
      {
        type: "cards",
        items: [
          { front: "Jeton", back: "Ligne dans le registre d'un contrat, qui circule d'adresse en adresse." },
          { front: "USDT", back: "Stablecoin de Tether, ≈ 1 $. Peut être [[gel|gelé]] par Tether." },
          { front: "USDC", back: "Stablecoin de Circle, ≈ 1 $. Peut aussi être gelé." },
          {
            front: "Contrat",
            back: "Programme inscrit dans la blockchain, à sa propre adresse, qui gère un jeton ou un service.",
          },
          { front: "Gas", back: "Frais payés dans la monnaie du réseau pour faire exécuter une opération." },
          { front: "Swap", back: "Échange direct d'un jeton contre un autre, sans compte." },
          { front: "Staking", back: "Fonds immobilisés pour toucher une rémunération ; ils restent au déposant." },
        ],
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
        options: [
          "Oui, en écrivant au réseau Bitcoin",
          "Non, aucun émetteur ne contrôle le bitcoin",
          "Oui, via l'OFAC",
        ],
        answer: 1,
        why: "Le bitcoin n'a pas d'émetteur ; on ne peut geler que des fonds déposés sur une plateforme.",
      },
      {
        q: "Un jeton s'appelle « USDT » mais n'a pas le contrat officiel. C'est…",
        options: ["Un USDT normal", "Un faux jeton sans valeur", "Un USDT gelé"],
        answer: 1,
        why: "Le nom est libre ; seul le contrat officiel émis par Tether a de la valeur.",
      },
      {
        q: "Pourquoi une même adresse 0x… peut-elle avoir des fonds sur Ethereum et sur Polygon ?",
        options: [
          "Parce que c'est une erreur",
          "Parce que ces réseaux sont compatibles EVM et utilisent le même format d'adresse",
          "Parce que Polygon copie Ethereum chaque nuit",
        ],
        answer: 1,
        why: "Les réseaux compatibles EVM partagent le format d'adresse : la même clé contrôle la même adresse sur chacun.",
      },
    ],
  },
  {
    slug: "portefeuilles",
    title: "Portefeuilles, clés et phrase de récupération",
    minutes: 7,
    summary: "Ce qu'est vraiment un portefeuille, ce qui donne accès aux fonds, et ce qu'il faut saisir.",
    blocks: [
      {
        type: "p",
        text: "Le mot est trompeur : un [[portefeuille]] (wallet en anglais) ne contient pas d'argent. L'argent est inscrit dans la blockchain, à des adresses. Le portefeuille contient les **clés** qui permettent de dépenser les fonds de ces adresses. Il ressemble plutôt à un trousseau : perdre le trousseau ne fait pas disparaître l'argent, mais empêche d'y accéder ; le trouver donne accès à tout.",
      },
      {
        type: "p",
        text: "Concrètement, un portefeuille est le plus souvent une application (sur téléphone ou ordinateur) ou un petit boîtier. Il fait trois choses : il garde les clés, il affiche le solde des adresses (en lisant la blockchain) et il signe les paiements quand l'utilisateur le demande.",
      },
      { type: "h", text: "Les trois éléments à connaître" },
      {
        type: "list",
        items: [
          "**L'adresse** : publique, on la donne pour être payé, comme un RIB. La connaître ne permet rien d'autre que d'envoyer des fonds et de lire l'historique.",
          "**La clé privée** : secrète, elle signe les paiements. Qui l'a, a l'argent. L'utilisateur ne la voit presque jamais : le portefeuille la garde pour lui.",
          "**La phrase de récupération** (12 ou 24 mots anglais, ou [[seed|seed]]) : c'est la sauvegarde de toutes les clés du portefeuille. Si le téléphone est perdu, on installe l'application sur un autre appareil, on tape les mots, et toutes les adresses et tous les fonds réapparaissent. Détail au chapitre <</cours/cles-adresses|Des 12 mots aux adresses>>.",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Celui qui connaît la phrase de récupération contrôle les fonds, où qu'il soit dans le monde, sans avoir besoin du téléphone ni du boîtier. Une phrase de 12 ou 24 mots trouvée sur un papier, dans des notes de téléphone, une photo ou un gestionnaire de mots de passe est un élément capital.",
      },
      {
        type: "p",
        text: "Certains utilisateurs ajoutent à leur phrase un mot de passe supplémentaire, appelé [[passphrase]] ou « 25e mot » : la même phrase ouvre alors un portefeuille différent selon le mot de passe. Une phrase trouvée qui ouvre un portefeuille vide peut donc cacher un second portefeuille, protégé par ce mot de passe.",
      },
      { type: "h", text: "Une personne, beaucoup d'adresses" },
      {
        type: "p",
        text: "Une même phrase peut produire un nombre illimité d'adresses. Les portefeuilles Bitcoin modernes en créent une nouvelle à chaque réception, pour préserver la discrétion de l'utilisateur. Une seule personne peut donc avoir des dizaines d'adresses, toutes issues de la même phrase, sans que rien ne les relie à première vue. La saisie du portefeuille, elle, les révèle toutes d'un coup.",
      },
      { type: "h", text: "Qui garde les clés ? Les deux grandes familles" },
      {
        type: "p",
        text: "C'est la question décisive pour l'enquêteur. Quand on a un compte sur une plateforme d'échange (Binance, Coinbase, Kraken…), ce n'est pas le client qui garde les clés, c'est la plateforme : le client n'a qu'un identifiant et un mot de passe, comme pour une banque en ligne. On parle de portefeuille « hébergé » (ou « custodial »). À l'inverse, avec un portefeuille « personnel » (application ou boîtier), l'utilisateur garde seul ses clés et personne d'autre ne peut toucher aux fonds.",
      },
      {
        type: "diagram",
        id: "garde",
        caption:
          "Sur une plateforme, c'est elle qui garde les clés et connaît le client : on la requiert. Dans un portefeuille personnel, il faut trouver la phrase, l'appareil ou le code.",
      },
      {
        type: "table",
        head: ["", "Portefeuille « hébergé »", "Portefeuille « personnel »"],
        rows: [
          [
            "Exemples",
            "Compte Binance, Coinbase, Kraken…",
            "[[portefeuille-logiciel|Trust Wallet, MetaMask, Exodus]], [[portefeuille-materiel|Ledger, Trezor]]…",
          ],
          ["Qui a les clés ?", "La plateforme", "L'utilisateur seul"],
          ["Identité", "Vérifiée (pièce d'identité)", "Aucune"],
          ["Réquisition", "Possible et efficace", "Inutile : personne à requérir"],
          ["Gel", "Par la plateforme", "Impossible (sauf USDT/USDC par l'émetteur)"],
          ["Saisie", "Par réquisition et ordonnance", "En trouvant la phrase ou l'appareil et son code"],
        ],
      },
      {
        type: "note",
        tone: "attention",
        text: "L'éditeur d'un portefeuille personnel (MetaMask, Trust Wallet, Exodus, Ledger…) n'a ni les clés ni, en général, l'identité de ses utilisateurs : une réquisition ne lui permet pas de bloquer ou de rendre des fonds. Il faut suivre les fonds jusqu'à une plateforme, ou saisir le portefeuille.",
      },
      { type: "h", text: "Chaud ou froid" },
      {
        type: "p",
        text: "Un portefeuille « chaud » garde ses clés sur un appareil connecté à internet : application de téléphone, logiciel d'ordinateur, extension de navigateur (MetaMask s'installe dans Chrome ou Firefox). C'est pratique, mais exposé aux virus et au piratage.",
      },
      {
        type: "p",
        text: "Un portefeuille « froid » garde les clés hors ligne. Le plus courant est le portefeuille matériel : un petit boîtier (Ledger, Trezor…) qui ressemble à une clé USB ou à une carte bancaire épaisse, protégé par un code PIN. Les clés ne sortent jamais du boîtier : il signe les paiements à l'intérieur. Sans le code PIN, le boîtier se bloque après quelques essais ; mais la phrase de récupération, si on la trouve, permet de tout recréer sans lui.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "En perquisition, cherchez : applications de portefeuille sur les téléphones, extensions de navigateur, boîtiers matériels, papiers ou plaques métalliques avec 12 ou 24 mots, gestionnaires de mots de passe, photos de mots. Ne transférez jamais de fonds sans l'accord du magistrat et sans l'adresse de réception fournie par l'Agrasc : voir le chapitre <</cours/saisie|Saisir et confisquer>>.",
      },
      {
        type: "cas",
        title: "perquisition",
        text: "Dans un tiroir, vous trouvez une plaque métallique gravée de 24 mots anglais, et sur le bureau un petit boîtier USB marqué « Ledger ».",
        question: "Qu'avez-vous trouvé, et quelle précaution prendre ?",
        answer:
          "Une **phrase de récupération** et un **portefeuille matériel** : ensemble, ils donnent accès aux fonds. Placez-les sous scellé, photographiez sans diffuser, ne tapez jamais les mots sur un site ou une application, et contactez le magistrat et l'Agrasc avant tout transfert.",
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
    slug: "cles-adresses",
    title: "Des 12 mots aux adresses : clés et dérivation",
    minutes: 6,
    summary:
      "Comment une phrase de récupération donne des clés puis des adresses, et reconnaître les formats d'adresse Bitcoin.",
    blocks: [
      {
        type: "p",
        text: "Tout part de la [[seed|phrase de récupération]]. Un calcul toujours identique, la [[derivation|dérivation]], en tire une suite de clés, puis d'adresses :",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "**Phrase** de 12 ou 24 mots (la seed).",
          "[[cle-privee|Clés privées]] : elles signent les paiements. Ne jamais les communiquer.",
          "[[cle-publique|Clés publiques]] : calculées depuis les clés privées, elles permettent de voir et de vérifier, pas de dépenser.",
          "[[adresse|Adresses]] : tirées des clés publiques, ce sont elles qu'on voit sur la blockchain (comme un RIB).",
        ],
      },
      { type: "diagram", id: "cles", caption: "De la phrase de récupération à l'adresse : un chemin à sens unique." },
      {
        type: "p",
        text: "Le calcul ne marche que dans un sens : de la phrase on retrouve les adresses, mais d'une adresse on ne retrouve jamais la clé ni la phrase. Chaque paiement porte une [[signature|signature]] faite avec la clé privée, que tout le monde peut vérifier.",
      },
      { type: "h", text: "Les chemins de dérivation" },
      {
        type: "p",
        text: "Une même phrase peut produire des adresses Bitcoin de plusieurs formats, des adresses Ethereum, Tron… Le [[chemin-derivation|chemin de dérivation]] dit lequel. Il s'écrit m/format'/réseau'/compte'/0/numéro.",
      },
      {
        type: "table",
        head: ["Chemin", "Norme", "Adresse produite"],
        rows: [
          ["m/44'/0'/0'/0/0", "[[bip-derivation|BIP44]] (classique)", "Bitcoin Legacy : 1…"],
          ["m/49'/0'/0'/0/0", "BIP49 ([[segwit|SegWit]] compatible)", "Bitcoin : 3…"],
          ["m/84'/0'/0'/0/0", "BIP84 (SegWit natif)", "Bitcoin : bc1q…"],
          ["m/86'/0'/0'/0/0", "BIP86 ([[taproot|Taproot]])", "Bitcoin : bc1p…"],
          ["m/44'/2'/0'/0/0", "BIP44", "Litecoin : L…"],
          ["m/44'/60'/0'/0/0", "BIP44", "Ethereum et réseaux EVM : 0x…"],
          ["m/44'/195'/0'/0/0", "BIP44", "Tron : T…"],
        ],
      },
      {
        type: "p",
        text: "Le deuxième nombre désigne le réseau : 0 pour Bitcoin, 2 pour Litecoin, 60 pour Ethereum, 195 pour Tron. Le dernier est le numéro de l'adresse : 0 pour la première, 1 pour la deuxième, etc.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Une phrase saisie peut détenir des fonds sur **plusieurs réseaux à la fois** (Bitcoin, Ethereum, Tron…) et sur des dizaines d'adresses par réseau. Il faut tous les vérifier.",
      },
      { type: "h", text: "Reconnaître une adresse Bitcoin" },
      {
        type: "table",
        head: ["Commence par", "Format", "Exemple"],
        rows: [
          ["1", "Legacy (le plus ancien)", "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"],
          ["3", "SegWit compatible ([[p2sh|P2SH]]), parfois multisignature", "3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy"],
          ["bc1q", "SegWit natif", "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"],
          ["bc1p", "Taproot (le plus récent)", "bc1p… (62 caractères)"],
        ],
      },
      {
        type: "p",
        text: "Les quatre formats désignent la même monnaie et peuvent s'envoyer des fonds entre eux. Le format donne un indice sur le logiciel utilisé (un portefeuille récent produit en général des bc1q… ou bc1p…).",
      },
      { type: "h", text: "Clés étendues : xprv et xpub" },
      {
        type: "p",
        text: "Entre la phrase et les adresses, le portefeuille calcule des **clés étendues**. La clé privée étendue (xprv) donne accès à tout le portefeuille ; la clé publique étendue ([[xpub]]) permet de calculer toutes ses adresses, sans pouvoir dépenser.",
      },
      {
        type: "diagram",
        id: "arbre",
        caption:
          "Une seule phrase engendre un arbre : clés étendues, puis autant de paires de clés et d'adresses que nécessaire.",
      },
      {
        type: "table",
        head: ["Élément trouvé", "Commence par", "Ce qu'il permet"],
        rows: [
          ["Phrase de récupération", "12 à 24 mots", "Tout reconstituer et dépenser, sur tous les réseaux"],
          ["Clé privée étendue", "xprv, yprv, zprv", "Contrôler tout le portefeuille d'un réseau"],
          ["Clé publique étendue", "xpub, ypub, zpub", "Voir toutes les adresses et leurs soldes, sans dépenser"],
          ["Clé privée simple", "5, K ou L (Bitcoin)", "Dépenser depuis une seule adresse"],
          ["Adresse", "1, 3, bc1, 0x, T…", "Consulter une seule adresse"],
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "Une xpub trouvée dans un logiciel ou un fichier est précieuse : en lecture seule, elle révèle **toutes les adresses** du portefeuille et donc l'ensemble des fonds, sans risque de les déplacer.",
      },
      { type: "h", text: "L'outil de Ian Coleman (BIP39)" },
      {
        type: "p",
        text: "Le site iancoleman.io/bip39 affiche, à partir d'une phrase : la graine, les clés étendues, les chemins de dérivation, et pour chaque chemin la liste des clés privées, clés publiques et adresses. Il peut aussi générer des phrases de test. C'est l'outil de référence pour comprendre ou vérifier la chaîne phrase → adresses.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Ne tapez **jamais une vraie phrase de récupération** (saisie, scellé) sur une page web en ligne : elle pourrait être captée et les fonds volés. L'outil existe en version hors ligne (un seul fichier HTML publié sur son dépôt GitHub) : à ouvrir sur un poste déconnecté, selon le protocole de votre service. Pour s'entraîner, utilisez des phrases générées par l'outil.",
      },
    ],
    quiz: [
      {
        q: "Avec une adresse Bitcoin, peut-on retrouver la phrase de récupération ?",
        options: [
          "Oui, avec l'outil de Ian Coleman",
          "Non, le calcul ne marche que dans un sens",
          "Oui, en requérant le réseau Bitcoin",
        ],
        answer: 1,
        why: "Phrase → clés → adresses : impossible de remonter dans l'autre sens.",
      },
      {
        q: "Dans le chemin m/44'/60'/0'/0/0, que désigne « 60 » ?",
        options: ["Le 60e compte", "Le réseau Ethereum", "60 adresses"],
        answer: 1,
        why: "Le deuxième nombre est le réseau : 0 = Bitcoin, 60 = Ethereum, 195 = Tron.",
      },
      {
        q: "Une adresse commence par « bc1p ». C'est…",
        options: ["Une adresse Bitcoin Taproot", "Une adresse Polygon", "Une adresse de plateforme"],
        answer: 0,
        why: "bc1p… est le format [[taproot|Taproot]] ([[bip-derivation|BIP86]]), le plus récent sur Bitcoin.",
      },
      {
        q: "Vous devez vérifier une phrase saisie. Où la saisir ?",
        options: [
          "Sur iancoleman.io depuis votre téléphone",
          "Dans un outil hors ligne, sur un poste déconnecté, selon le protocole",
          "Dans un moteur de recherche",
        ],
        answer: 1,
        why: "Une phrase saisie en ligne peut être captée : les fonds seraient perdus.",
      },
    ],
  },
  {
    slug: "logiciels-portefeuille",
    title: "Les logiciels de portefeuille",
    minutes: 5,
    summary: "Electrum, Sparrow, MetaMask, Rabby : les reconnaître et savoir ce qu'ils montrent.",
    blocks: [
      {
        type: "p",
        text: "En perquisition ou dans une audition, on rencontre souvent les mêmes logiciels. Savoir ce qu'ils sont aide à comprendre ce que le suspect pouvait faire et ce qu'on peut en tirer.",
      },
      {
        type: "table",
        head: ["Logiciel", "Réseaux", "Support", "Ce qu'il permet"],
        rows: [
          [
            "Electrum",
            "Bitcoin uniquement",
            "Ordinateur",
            "Créer, restaurer depuis une phrase, voir clés et adresses, envoyer, signer, multisignature.",
          ],
          [
            "Sparrow",
            "Bitcoin uniquement",
            "Ordinateur",
            "Vue détaillée : entrées, sorties, UTXO, frais, chemins de dérivation, signatures. Niveau intermédiaire à avancé.",
          ],
          [
            "MetaMask",
            "Ethereum et réseaux EVM",
            "Extension de navigateur, téléphone",
            "Comptes, jetons, ajout de réseaux, connexion aux applications DeFi, signature.",
          ],
          [
            "Rabby",
            "Ethereum et réseaux EVM",
            "Extension de navigateur",
            "Proche de MetaMask, affiche d'emblée les soldes sur plusieurs réseaux.",
          ],
        ],
      },
      { type: "h", text: "Sur un téléphone" },
      {
        type: "p",
        text: "Les portefeuilles les plus courants chez les particuliers sont des applications mobiles multi-réseaux : Trust Wallet, Exodus, Coinbase Wallet (à ne pas confondre avec le compte Coinbase : c'est un portefeuille personnel, Coinbase n'a pas les clés), ou, pour Tron et l'USDT, TronLink, imToken ou TokenPocket, très répandus dans les escroqueries en USDT. Ils sont souvent protégés par un code ou par l'empreinte digitale. Une fois ouverts, ils affichent les adresses (bouton « Recevoir »), les soldes et l'historique ; leurs réglages permettent en général d'afficher la phrase de récupération, après une nouvelle saisie du code.",
      },
      { type: "h", text: "Les applications des portefeuilles matériels" },
      {
        type: "p",
        text: "Un boîtier Ledger ou Trezor s'utilise avec une application sur ordinateur ou téléphone (Ledger Live, Trezor Suite). L'application affiche les comptes et les soldes ; le boîtier, lui, garde les clés et doit être branché et déverrouillé par son code PIN pour signer. Trouver Ledger Live sur un ordinateur indique donc qu'un boîtier existe quelque part, et l'historique de l'application montre les adresses utilisées, même sans le boîtier.",
      },
      { type: "h", text: "Electrum : la limite d'adresses" },
      {
        type: "p",
        text: "Une phrase de récupération peut produire un nombre illimité d'adresses, dans l'ordre (1re, 2e, 3e…). Quand on restaure un portefeuille, le logiciel ne peut pas toutes les vérifier : il parcourt les adresses dans l'ordre et s'arrête après 20 adresses vides d'affilée (la « gap limit », limite d'écart). Si le suspect a créé beaucoup d'adresses sans les utiliser, par exemple pour les donner à ses victimes, des adresses plus lointaines peuvent contenir des fonds sans apparaître. Dans la console d'Electrum (menu Affichage → Console), la commande wallet.change_gap_limit(100) fait afficher les 100 premières adresses.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Dans la même console, getmasterprivate() affiche la clé privée maîtresse : elle donne le contrôle de tous les fonds. Ne l'affichez, ne la photographiez et ne la recopiez qu'en application du protocole de saisie de votre service.",
      },
      { type: "h", text: "Suivre sans pouvoir dépenser" },
      {
        type: "p",
        text: "Une [[cle-publique|clé publique étendue]] (xpub, ypub, zpub) se lit dans les informations du portefeuille. Importée dans Electrum ou Sparrow, elle crée un portefeuille en lecture seule (« watch-only ») qui affiche toutes les adresses et tout l'historique sans aucun moyen de dépenser : utile pour documenter un portefeuille sans risque.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Une extension MetaMask ou Rabby dans un navigateur indique un usage Ethereum ou EVM. Notez les adresses affichées (comptes), puis vérifiez-les dans Kryptoflux sur chaque réseau (Ethereum, Base, Arbitrum, Polygon) : un compte MetaMask est la même adresse 0x… partout.",
      },
      {
        type: "cards",
        items: [
          {
            front: "Electrum",
            back: "Bitcoin uniquement, sur ordinateur. Console : limite d'adresses, clé maîtresse.",
          },
          { front: "Sparrow", back: "Bitcoin uniquement, vue détaillée des UTXO et des signatures." },
          { front: "MetaMask", back: "Ethereum et réseaux EVM, extension de navigateur ou téléphone." },
          { front: "Rabby", back: "Comme MetaMask, avec les soldes de tous les réseaux EVM d'un coup d'œil." },
          { front: "xpub", back: "Clé publique étendue : voir tout le portefeuille sans pouvoir dépenser." },
          { front: "Gap limit", back: "Nombre d'adresses vides affichées d'avance (20 par défaut)." },
        ],
      },
    ],
    quiz: [
      {
        q: "Electrum gère…",
        options: ["Bitcoin uniquement", "Ethereum et Tron", "Toutes les cryptomonnaies"],
        answer: 0,
        why: "Electrum est un portefeuille Bitcoin uniquement ; MetaMask et Rabby servent pour Ethereum et les réseaux EVM.",
      },
      {
        q: "Pourquoi utiliser wallet.change_gap_limit(100) dans Electrum ?",
        options: [
          "Pour augmenter les frais",
          "Pour afficher davantage d'adresses du portefeuille",
          "Pour bloquer le portefeuille",
        ],
        answer: 1,
        why: "Par défaut, seules 20 adresses d'avance sont affichées ; on peut en manquer.",
      },
      {
        q: "Une xpub permet…",
        options: [
          "De dépenser les fonds",
          "De voir toutes les adresses et l'historique sans pouvoir dépenser",
          "De retrouver la phrase de récupération",
        ],
        answer: 1,
        why: "C'est une clé publique étendue : lecture seule.",
      },
    ],
  },
  {
    slug: "transactions",
    title: "Lire une transaction",
    minutes: 7,
    summary: "Txid, expéditeur, destinataire, montant, frais : décoder ce que montre la fiche.",
    blocks: [
      {
        type: "p",
        text: "Chaque [[transaction]] a un identifiant unique, le [[txid]] : 64 caractères (chiffres et lettres de a à f), précédés de 0x sur Ethereum et les réseaux compatibles. C'est l'empreinte de la transaction : elle la désigne sans ambiguïté, sur toute la planète. C'est la référence à citer dans un procès-verbal et dans une réquisition, avec la date UTC et le montant.",
      },
      {
        type: "p",
        text: "Toutes les blockchains ne décrivent pas un paiement de la même façon. Il existe deux grandes manières de tenir le registre, et il faut savoir laquelle on lit : la lecture d'une fiche, et le suivi des fonds, en dépendent.",
      },
      { type: "h", text: "Modèle « comptes » : Ethereum, Tron" },
      {
        type: "p",
        text: "C'est le modèle le plus intuitif, celui d'un compte bancaire : chaque adresse a un solde, et une transaction dit qu'une adresse « de » (From) envoie un montant à une adresse « vers » (To). Le solde de l'une baisse, celui de l'autre monte.",
      },
      {
        type: "p",
        text: "Une fiche de transaction Ethereum ou Tron montre en plus : les frais payés (en ETH ou TRX), le bloc et l'heure, le statut (réussie ou échouée : une transaction échouée est inscrite quand même, et ses frais sont perdus, mais aucun fonds n'a bougé) et le « nonce », un compteur qui numérote les transactions envoyées par l'adresse (la 1re, la 2e…).",
      },
      {
        type: "p",
        text: "Piège classique : pour un transfert de jeton, le champ « To » n'est pas le destinataire mais **le contrat du jeton** (celui de l'USDT, par exemple), et le champ « Value » vaut 0. Le vrai destinataire et le vrai montant figurent dans la partie « Token Transfers » (transferts de jetons) : la transaction est une demande adressée au contrat, qui déplace les jetons d'une ligne à l'autre de son registre. Kryptoflux affiche directement le destinataire et le montant réels.",
      },
      { type: "h", text: "Modèle « pièces » : Bitcoin, Litecoin" },
      {
        type: "p",
        text: "Bitcoin fonctionne comme un porte-monnaie rempli de billets et de pièces de toutes valeurs. Chaque somme reçue reste une « pièce » distincte, d'un montant précis, tant qu'elle n'est pas dépensée. Pour payer, on donne des pièces entières : elles forment les [[entrees-sorties|entrées]] de la transaction. La transaction crée de nouvelles pièces, les sorties : une pour le destinataire et, comme on ne peut pas couper une pièce, une autre qui rend l'excédent à l'expéditeur. C'est la [[monnaie-rendue|monnaie rendue]], envoyée le plus souvent vers une adresse neuve qui lui appartient.",
      },
      {
        type: "p",
        text: "Les frais ne sont écrits nulle part : c'est la différence entre le total des entrées et le total des sorties, que le mineur empoche.",
      },
      {
        type: "p",
        text: "Exemple : l'escroc a 0,5 BTC et en envoie 0,1. La transaction aura une sortie de 0,1 BTC vers le destinataire et une sortie d'environ 0,4 BTC (moins les frais) vers une adresse de l'escroc.",
      },
      {
        type: "diagram",
        id: "utxo",
        caption:
          "Une transaction Bitcoin : des entrées entières, une sortie vers le destinataire et la monnaie rendue.",
      },
      { type: "video", id: "video-transaction", title: "Une transaction bitcoin, pas à pas" },
      {
        type: "p",
        text: "Pour l'enquêteur, la question clé est donc : **laquelle des sorties est la monnaie rendue ?** C'est elle qui continue la piste de l'expéditeur. Plusieurs indices aident, aucun n'est une certitude : le paiement est souvent un montant rond (0,1 BTC, ou l'équivalent rond en euros) alors que la monnaie rendue a des décimales quelconques ; la monnaie rendue part vers une adresse neuve, du même type que les adresses d'entrée (bc1q… si les entrées sont en bc1q…) ; et elle est souvent dépensée plus tard avec d'autres fonds de l'expéditeur.",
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
          "« + Graphe » ajoute le flux au schéma du dossier.",
        ],
      },
      { type: "h", text: "UTXO et frais Bitcoin" },
      {
        type: "p",
        text: "Les « pièces » de Bitcoin ont un nom technique : les [[utxo|UTXO]] (Unspent Transaction Outputs, sorties de transaction non dépensées). Le solde d'une adresse n'est pas un nombre inscrit quelque part : c'est la somme de ses UTXO. Une transaction consomme des UTXO entiers et en crée de nouveaux.",
      },
      {
        type: "p",
        text: "Sur Bitcoin, les frais ne dépendent pas du montant envoyé mais de la place que la transaction occupe dans le bloc (plus elle a d'entrées, plus elle est lourde). Ils se mesurent en [[sat-vb|sat/vB]] : satoshis (le cent-millionième de bitcoin) par unité de taille. Comme la place dans chaque bloc est limitée, les mineurs choisissent les transactions qui paient le plus par unité : payer plus, c'est passer plus vite.",
      },
      {
        type: "p",
        text: "Sur mempool.space, une transaction affiche : entrées, sorties, montants, frais, taille et poids, taux de frais, bloc et statut. Un taux très élevé par rapport aux autres transactions du moment trahit souvent une personne pressée de déplacer les fonds, par exemple juste après une escroquerie ou à l'annonce d'une enquête.",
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
      {
        q: "Qu'est-ce qu'un UTXO ?",
        options: ["Une adresse de plateforme", "Un montant reçu et pas encore dépensé", "Un type de jeton"],
        answer: 1,
        why: "Le solde Bitcoin d'une adresse est la somme de ses UTXO.",
      },
    ],
  },
  {
    slug: "tracage",
    title: "Suivre l'argent : la méthode",
    minutes: 6,
    summary: "Du versement de la victime jusqu'à une plateforme, saut par saut, en qualifiant chaque lien.",
    blocks: [
      {
        type: "list",
        ordered: true,
        items: [
          "**Partir d'un fait certain** : l'adresse donnée par la victime et sa transaction (relevé de la plateforme de la victime, capture d'écran avec txid).",
          "**Ouvrir un dossier** (<</dossiers|Dossiers>>) avec le numéro de procédure : chaque consultation y est tracée.",
          "**Retrouver le versement** sur la fiche de l'adresse (filtres par date et montant).",
          "**Suivre la sortie** : que deviennent les fonds ? Ouvrez l'adresse « vers » des transactions sortantes, et ajoutez chaque flux au <</graphe|graphe>>.",
          "**Recommencer** jusqu'à une étiquette « plateforme », un point de rupture ou des fonds immobiles.",
          "**Qualifier** chaque flux : établi, probable ou hypothèse.",
          "**Exporter** le dossier et préparer la <</requisition|réquisition>>.",
        ],
      },
      {
        type: "diagram",
        id: "parcours",
        caption:
          "Saut après saut, chaque flèche est qualifiée : établi, probable ou hypothèse, jusqu'à une plateforme ou un point de rupture.",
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
          [
            "Probable",
            "Déduction solide mais non prouvée",
            "La sortie de 499 USDT, 3 min après, correspond au versement",
          ],
          ["Hypothèse", "Piste à vérifier", "Ces deux adresses appartiennent au même escroc"],
        ],
      },
      {
        type: "p",
        text: "Pourquoi ces [[certitude|niveaux de certitude]] ? Parce qu'un traçage mélange deux choses de nature différente : ce que la blockchain montre (une transaction de A vers B existe, c'est un fait) et ce que l'enquêteur en déduit (ces fonds-là sont ceux de la victime, ces deux adresses sont au même homme). Une défense attaquera d'abord les déductions présentées comme des faits. Qualifier chaque lien protège la procédure : ce qui est établi l'est sans discussion, ce qui est probable est argumenté, ce qui est une hypothèse est signalé comme tel et pourra être confirmé par une réquisition. Ces niveaux apparaissent dans le graphe et dans le rapport.",
      },
      { type: "h", text: "Les pièges classiques" },
      {
        type: "list",
        items: [
          "**Adresse sosie** : un escroc crée une adresse qui commence et finit par les mêmes caractères qu'une vraie ([[sosie|adresse piège]]), en espérant qu'on ne vérifie que le début et la fin. Comparez toujours l'adresse entière, caractère par caractère, ou mieux, copiez-collez.",
          "**Explosion des pistes** : une adresse de plateforme a des millions de transactions, et suivre ses sorties revient à suivre tous les clients de la plateforme. Arrêtez-vous à l'adresse de dépôt de la plateforme : c'est elle qu'on requiert.",
          "**Poussière** (« dust ») : de minuscules montants, quelques centimes, envoyés à des milliers d'adresses, pour faire de la publicité, pour préparer un empoisonnement d'adresse ou pour tenter de pister les portefeuilles. Ces envois ne disent rien des fonds de la victime : ignorez-les.",
          "**Les fonds mélangés** : quand l'adresse de l'escroc reçoit d'autres fonds avant de renvoyer, on ne peut pas dire quelle part de chaque sortie vient de la victime. Raisonnez sur les montants et la chronologie, et qualifiez « probable » plutôt qu'« établi ».",
        ],
      },
      {
        type: "note",
        tone: "retenir",
        text: "Le but n'est pas de suivre chaque centime, mais d'atteindre le plus vite possible un point où une identité ou un gel est obtenable.",
      },
      { type: "h", text: "Clusters, on-chain et off-chain" },
      {
        type: "p",
        text: "Regrouper des adresses qu'on pense tenues par la même entité forme un [[cluster|cluster]]. Les outils d'analyse le font à grande échelle, mais un cluster reste une **déduction** : à qualifier « probable » ou « hypothèse », jamais « établi » sans élément extérieur.",
      },
      {
        type: "p",
        text: "Tout ce qui est [[on-chain|on-chain]] (dans la blockchain) se lit librement. Tout ce qui se passe à l'intérieur d'une plateforme est off-chain : un virement entre deux clients de Binance n'apparaît pas sur la blockchain. Seule la réquisition permet de le voir.",
      },
      {
        type: "cas",
        title: "le regroupement",
        text: "Trois victimes différentes ont payé trois adresses différentes. En les ouvrant, vous constatez que les trois adresses ont envoyé leurs fonds, le même jour, vers une même adresse X.",
        question: "Que pouvez-vous en déduire, et avec quel degré de certitude ?",
        answer:
          "Les trois flux vers X sont **établis** (ils sont dans la blockchain). Que X appartienne au même réseau d'escrocs est **probable** : c'est un point de regroupement. Suivez la sortie de X : c'est souvent là que les fonds partent vers une plateforme. Pensez aussi à rapprocher les procédures.",
      },
    ],
    quiz: [
      {
        q: "Vous atteignez une adresse étiquetée « Binance ». Que faire ?",
        options: [
          "Continuer à suivre les sorties de Binance",
          "Arrêter et préparer une réquisition à Binance",
          "Ignorer l'étiquette",
        ],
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
      {
        q: "Un outil d'analyse regroupe 40 adresses dans un même « cluster ». C'est…",
        options: [
          "Une preuve qu'elles appartiennent à la même personne",
          "Une déduction à qualifier et à confirmer",
          "Une information de la blockchain elle-même",
        ],
        answer: 1,
        why: "Le regroupement repose sur des indices ; il doit être confirmé par d'autres éléments.",
      },
    ],
  },
  {
    slug: "plateformes",
    title: "Plateformes d'échange et réquisitions",
    minutes: 5,
    summary: "Là où le traçage débouche sur une identité : ce qu'une plateforme sait et comment le demander.",
    blocks: [
      {
        type: "p",
        text: "Une [[plateforme]] d'échange (Binance, Coinbase, Kraken, OKX…) est une entreprise qui permet d'acheter et vendre des cryptomonnaies contre des euros, et de les échanger entre elles. C'est le point de passage obligé de la plupart des fonds criminels : tôt ou tard, il faut convertir les cryptos en monnaie utilisable.",
      },
      {
        type: "p",
        text: "Les plateformes régulées sont soumises aux règles de lutte contre le blanchiment : avant d'ouvrir un compte, elles vérifient l'identité du client (« [[kyc|KYC]] », Know Your Customer : pièce d'identité, selfie, parfois justificatif de domicile et origine des fonds), relient le compte à un compte bancaire et surveillent les opérations. Elles doivent aussi signaler les opérations suspectes à la cellule de renseignement financier (Tracfin en France).",
      },
      { type: "h", text: "Les adresses de dépôt" },
      {
        type: "p",
        text: "Une plateforme fonctionne comme une banque : le client n'a pas de clés, seulement un compte. Pour qu'il puisse y verser des cryptos, la plateforme lui attribue une [[adresse-depot|adresse de dépôt]] personnelle, qu'elle contrôle. Quand des fonds arrivent sur cette adresse, la plateforme crédite le compte du client correspondant.",
      },
      {
        type: "p",
        text: "Puis, régulièrement, elle vide les adresses de dépôt de tous ses clients vers ses grands portefeuilles communs : des adresses qui reçoivent et envoient des milliers de transactions par jour. À partir de là, les fonds de tous les clients sont mélangés, et suivre ces adresses n'a plus de sens. C'est pourquoi **on s'arrête à l'adresse de dépôt** : elle désigne un seul client. C'est elle, avec le txid, qu'il faut indiquer dans la réquisition.",
      },
      {
        type: "p",
        text: "De même, ce qui se passe à l'intérieur de la plateforme n'apparaît pas sur la blockchain : un achat, une vente, un virement d'un client à un autre ne sont inscrits que dans les livres de la plateforme. Seule la réquisition permet de les voir. Quand le client retire des fonds, ils repartent d'un portefeuille commun de la plateforme vers l'adresse de son choix : la piste reprend sur la blockchain, à partir des adresses de retrait que la plateforme communique.",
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
        text: "Les plateformes qui servent des clients français doivent être agréées au titre du <<src:mica|règlement européen MiCA>> ([[casp|prestataires de services sur crypto-actifs]] ; on parlait avant juillet 2026 de « PSAN » enregistrés auprès de l'[[amf|AMF]]). La <<src:amf-listes-blanches|liste blanche de l'AMF>> est publique. Les grandes plateformes étrangères disposent en général d'un portail dédié aux forces de l'ordre : voir l'<</requisition#annuaire|annuaire>>.",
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
      { type: "h", text: "CEX ou DEX ?" },
      {
        type: "diagram",
        id: "cex-dex",
        caption:
          "Plateforme centralisée : une société à requérir. Plateforme décentralisée : un programme, sans identité.",
      },
      {
        type: "table",
        head: ["", "CEX (centralisée)", "DEX (décentralisée)"],
        rows: [
          ["Exemples", "Binance, Coinbase, Kraken", "Uniswap, PancakeSwap, Curve"],
          ["Qui tient les fonds ?", "La société", "Personne : un contrat"],
          ["Identité des clients", "Vérifiée", "Aucune"],
          ["Réquisition", "Oui", "Non : on suit le [[swap|swap]] sur la blockchain"],
        ],
      },
    ],
    quiz: [
      {
        q: "Qu'indiquer en priorité dans une réquisition à une plateforme ?",
        options: [
          "Le nom de la victime seulement",
          "Adresse de dépôt, réseau, txid, date UTC, montant",
          "Le cours du bitcoin",
        ],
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
      {
        q: "Les fonds passent par Uniswap (DEX) pour être échangés en USDC. Que faire ?",
        options: ["Requérir Uniswap", "Suivre les USDC à la sortie du swap, sur la blockchain", "Arrêter le traçage"],
        answer: 1,
        why: "Un DEX n'a pas de clients identifiés : on reprend la trace du jeton obtenu.",
      },
    ],
  },
  {
    slug: "obstacles",
    title: "Les obstacles : mélangeurs, ponts, échanges",
    minutes: 9,
    summary: "Les techniques qui cassent la piste, et comment les reconnaître.",
    blocks: [
      {
        type: "p",
        text: "Celui qui veut cacher l'origine de fonds sait que la blockchain garde tout. Il ne peut pas effacer la trace ; il cherche donc à la **casser** (rendre impossible le lien entre ce qui entre et ce qui sort) ou à la **noyer** (la multiplier jusqu'à décourager le suiveur). Chaque technique a sa signature, et presque toutes laissent une piste. Les reconnaître évite deux erreurs : s'arrêter trop tôt, ou affirmer un lien qui n'est qu'une hypothèse.",
      },
      { type: "h", text: "Les mélangeurs" },
      {
        type: "p",
        text: "Un [[melangeur|mélangeur]] (« mixer ») met en commun les fonds de nombreux utilisateurs puis les redistribue. L'utilisateur dépose, attend, puis retire la même somme (moins une commission) vers une adresse neuve. Comme des centaines de personnes déposent et retirent les mêmes montants, on ne peut plus dire quel retrait correspond à quel dépôt.",
      },
      {
        type: "p",
        text: "Il en existe deux sortes. Les mélangeurs centralisés sont des sociétés, souvent clandestines, qui reçoivent les fonds et en renvoient d'autres : plusieurs ont été démantelés par les autorités, et leurs serveurs saisis ont parfois permis de relier dépôts et retraits. Les mélangeurs décentralisés, comme [[tornado-cash|Tornado Cash]] sur Ethereum, sont des contrats : on y dépose des montants fixes (0,1, 1, 10 ou 100 ETH), et on retire plus tard avec un code secret, vers n'importe quelle adresse.",
      },
      {
        type: "diagram",
        id: "melangeur",
        caption: "Un mélangeur mêle les fonds de nombreuses personnes : le lien entre entrée et sortie est cassé.",
      },
      {
        type: "p",
        text: "Ce qu'on peut faire : noter précisément l'entrée (montant, heure, txid) ; chercher des retraits de même montant dans les heures ou jours suivants, surtout s'ils partent vers des adresses neuves qui rejoignent ensuite une plateforme ; et rester prudent, car tout rapprochement est une **hypothèse**. Le passage par un mélangeur est en lui-même un élément d'enquête : il caractérise souvent une volonté de dissimulation, donc du blanchiment.",
      },
      { type: "h", text: "Le CoinJoin" },
      {
        type: "p",
        text: "Le [[coinjoin|CoinJoin]] est la version Bitcoin du mélange, sans intermédiaire qui garde les fonds : plusieurs utilisateurs signent ensemble une seule grosse transaction, qui a beaucoup d'entrées et beaucoup de sorties de **montants identiques**. On ne sait pas quelle sortie revient à quelle entrée. Certains logiciels de portefeuille le proposent en un clic. On le reconnaît à sa forme : des dizaines d'entrées, des dizaines de sorties au montant rond identique. Attention : la règle de l'entrée commune (plusieurs adresses en entrée = un même détenteur) ne s'y applique pas.",
      },
      { type: "h", text: "Les ponts entre blockchains" },
      {
        type: "p",
        text: "Un [[pont]] (« bridge ») fait passer des fonds d'une blockchain à une autre, par exemple de l'USDT d'Ethereum vers Tron, ou de l'ETH vers Arbitrum. En réalité rien ne voyage : le pont bloque les fonds dans un contrat du premier réseau et libère ou crée l'équivalent sur le second. La piste ne se casse pas, elle **change de registre** : il faut aller chercher l'arrivée sur l'autre blockchain, avec le même montant (moins les frais), quelques minutes plus tard, souvent vers la même adresse 0x….",
      },
      {
        type: "diagram",
        id: "pont",
        caption:
          "Le pont verrouille les jetons sur le premier réseau et les libère sur le second : la piste continue sur l'autre blockchain.",
      },
      { type: "h", text: "Les échanges de jetons" },
      {
        type: "p",
        text: "Changer d'USDT en ETH, ou d'ETH en USDC, sur un échange décentralisé ([[swap]]) ne casse rien : la transaction d'échange est publique et montre ce qui entre et ce qui sort. Il faut simplement continuer à suivre le nouveau jeton. Les services d'échange instantané (sites où l'on envoie une crypto et reçoit une autre, sans ouvrir de compte) sont des sociétés : parfois peu regardantes sur l'identité, elles gardent au moins les adresses de départ et d'arrivée, l'adresse IP et parfois un courriel. Une réquisition est possible si la société est identifiée.",
      },
      { type: "h", text: "La chaîne d'épluchage (« peel chain »)" },
      {
        type: "p",
        text: "Une grosse somme passe d'adresse en adresse ; à chaque saut, une petite partie est détachée vers une plateforme ou un autre service, et le reste continue vers une adresse neuve. Sur des dizaines de sauts, les fonds sont dispersés par petites sommes, chacune trop faible pour attirer l'attention. Pour suivre : à chaque saut, le gros montant (la monnaie rendue) est la suite de la chaîne, et chaque petite sortie vers une plateforme est une réquisition possible.",
      },
      {
        type: "diagram",
        id: "peel",
        caption:
          "À chaque saut, une petite part part vers une plateforme, le reste continue : suivre le gros montant, requérir chaque plateforme touchée.",
      },
      { type: "h", text: "Les autres techniques" },
      {
        type: "list",
        items: [
          "**Le fractionnement** : une somme est découpée en dizaines de petits envois vers autant d'adresses, puis regroupée plus loin. Cherchez le point de regroupement.",
          "**Les adresses jetables** : une adresse neuve à chaque étape. Elles n'ont qu'une entrée et une sortie : c'est justement ce qui les signale.",
          "**La conversion en Monero** : les fonds deviennent invisibles sur la blockchain. Il reste la plateforme ou le service qui a fait la conversion.",
          "**Les échanges de particulier à particulier** (« P2P ») : la crypto est vendue contre un virement bancaire ou des espèces à un autre particulier. Si cela passe par l'espace P2P d'une plateforme, celle-ci connaît les deux parties ; sinon, le virement bancaire est la piste.",
        ],
      },
      {
        type: "table",
        head: ["Technique", "Principe", "Ce qu'on peut faire"],
        rows: [
          [
            "[[melangeur|Mélangeur]] ([[tornado-cash|Tornado Cash]], etc.)",
            "Des fonds de nombreuses personnes sont mis en commun puis redistribués",
            "Noter l'entrée, chercher des sorties de mêmes montants et dates : hypothèse seulement",
          ],
          [
            "[[coinjoin|CoinJoin]] (Bitcoin)",
            "Plusieurs utilisateurs font une transaction commune à montants égaux",
            "Même approche ; ne pas appliquer la règle de l'entrée commune",
          ],
          [
            "Pont (« bridge »)",
            "Les fonds quittent une blockchain et réapparaissent sur une autre",
            "Retrouver la transaction d'arrivée sur l'autre réseau (même montant, quelques minutes après)",
          ],
          [
            "Échange décentralisé (swap)",
            "Un jeton est échangé contre un autre (USDT → ETH)",
            "Le txid montre ce qui entre et ce qui sort : la piste continue",
          ],
          [
            "Service d'échange instantané",
            "Société qui échange sans compte (parfois sans KYC)",
            "Réquisition possible si la société est identifiée",
          ],
          [
            "Chaîne d'épluchage (« peel »)",
            "Une grosse somme est écrémée petit à petit sur des dizaines de sauts",
            "Suivre la grosse sortie (la monnaie rendue) à chaque saut",
          ],
          ["Conversion en Monero", "Les fonds deviennent invisibles", "Travailler sur la plateforme de conversion"],
        ],
      },
      {
        type: "p",
        text: "Kryptoflux signale les adresses que les listes publiques attribuent à un mélangeur, un pont ou un service connu, et les marque comme points de rupture dans le graphe.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Tout lien « de l'autre côté » d'un mélangeur ou d'un CoinJoin reste une hypothèse tant qu'un élément extérieur (réquisition, saisie) ne le confirme pas. Indiquez-le comme tel dans le graphe. Pour un pont ou un swap, le lien peut en revanche être établi : la blockchain le montre.",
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
        type: "p",
        text: "La plupart des plaintes suivent quelques scénarios bien rodés. Les reconnaître aide à poser les bonnes questions à la victime, à savoir quelles traces chercher et à agir dans le bon ordre : d'abord ce qui peut encore être gelé, ensuite le traçage.",
      },
      { type: "h", text: "Le faux placement" },
      {
        type: "p",
        text: "C'est l'escroquerie la plus lourde en montants. Le contact naît sur un réseau social, une application de rencontre, une publicité utilisant l'image d'une personnalité, ou un « mauvais numéro » qui devient une conversation amicale. Après des jours ou des semaines de mise en confiance, l'escroc présente une « opportunité » : un site ou une application d'investissement, d'apparence professionnelle.",
      },
      {
        type: "p",
        text: "La victime achète des cryptos (le plus souvent des USDT) sur une vraie plateforme, puis les envoie à l'adresse indiquée par le faux site. Le site affiche des gains fictifs ; un premier petit retrait est parfois honoré pour rassurer. Puis la victime investit davantage, et quand elle veut tout retirer, on lui réclame des « taxes », des « frais de déblocage » ou une « caution ». Aucun retrait n'arrive jamais.",
      },
      {
        type: "list",
        items: [
          "**Traces** : les adresses de dépôt fournies par le faux site (souvent une par versement), les txid dans l'historique de la plateforme de la victime, le nom de domaine du site, les comptes de messagerie.",
          "**Fonds** : USDT sur Tron, très souvent, regroupés vite puis envoyés vers des plateformes, fréquemment hors d'Europe.",
          "**Priorité** : vérifier si des USDT sont encore sur les adresses, pour demander un gel.",
        ],
      },
      { type: "video", id: "video-escroquerie", title: "Le trajet de l'argent d'une escroquerie" },
      { type: "h", text: "Le faux conseiller, le faux support" },
      {
        type: "p",
        text: "Un faux conseiller bancaire, un faux agent de la plateforme ou un faux policier appelle la victime : son compte serait piraté, il faut « mettre l'argent en sécurité ». Il la guide pour acheter des cryptos et les envoyer vers une adresse « sécurisée », qui est la sienne. Variante : un faux support technique prend la main sur l'ordinateur à distance. Traces : le numéro appelant (souvent usurpé), les logiciels de prise en main à distance installés, l'adresse destinataire.",
      },
      { type: "h", text: "L'empoisonnement d'adresse" },
      {
        type: "p",
        text: "L'escroc repère une victime qui fait des paiements réguliers. Il crée une adresse qui commence et finit par les mêmes caractères qu'une adresse que la victime utilise ([[sosie|adresse piège]]), puis lui envoie un montant nul ou minuscule depuis cette adresse. L'adresse piège apparaît ainsi dans l'historique de la victime. Au paiement suivant, la victime copie l'adresse depuis son historique sans tout vérifier, et paie l'escroc. Signe caractéristique : dans l'historique, une transaction de 0 juste après un vrai paiement, depuis une adresse ressemblante.",
      },
      { type: "h", text: "L'autorisation malveillante (« drainer »)" },
      {
        type: "p",
        text: "Sur les réseaux compatibles Ethereum, un contrat peut être autorisé à dépenser les jetons d'une adresse : c'est la fonction « approve ». Les escrocs créent de faux sites (faux airdrop, faux NFT, fausse plateforme) qui demandent à la victime de « connecter son portefeuille » et de signer. Ce qu'elle signe, c'est une autorisation. Plus tard, le contrat de l'escroc vide ses jetons avec « transferFrom », sans qu'elle ait rien envoyé elle-même.",
      },
      {
        type: "diagram",
        id: "drainer",
        caption:
          "La victime signe une autorisation sur un faux site ; le contrat de l'escroc vide ensuite ses jetons sans autre signature.",
      },
      {
        type: "p",
        text: "Sur l'explorateur, on cherche la transaction « approve » (ou une signature « permit ») et l'adresse autorisée (« spender ») : c'est le point de départ du traçage. Conseillez à la victime de révoquer les autorisations restantes pour protéger ce qui reste.",
      },
      { type: "h", text: "Rançongiciel et sextorsion" },
      {
        type: "p",
        text: "Un rançongiciel chiffre les fichiers d'une entreprise ou d'une collectivité et réclame une rançon en bitcoins. La sextorsion par courriel prétend détenir des images compromettantes et exige un paiement. Dans les deux cas, l'adresse de paiement est donnée dans le message. Les campagnes de sextorsion envoient le même message à des milliers de personnes : une même adresse peut concerner des centaines de victimes. Recherchez-la sur internet et dans les bases de plaintes : d'autres procédures peuvent exister.",
      },
      { type: "h", text: "La fausse récupération" },
      {
        type: "p",
        text: "Après une première escroquerie, la victime est recontactée par de faux avocats, de faux « hackers éthiques », de faux enquêteurs ou de fausses autorités qui promettent de récupérer ses fonds contre des frais. C'est une seconde escroquerie, souvent menée par le même réseau, qui connaît déjà la victime. Prévenez systématiquement les victimes : aucun service sérieux ne garantit la récupération de cryptos contre paiement d'avance.",
      },
      { type: "h", text: "Achat en espèces ou par coupon" },
      {
        type: "p",
        text: "Certaines victimes achètent des cryptos en espèces dans un distributeur, ou avec un coupon acheté en bureau de tabac, puis les envoient à l'escroc. Le point d'achat peut avoir des traces : ticket, vidéosurveillance, numéro de coupon, données du fournisseur du service.",
      },
      {
        type: "note",
        tone: "terrain",
        text: "Demandez toujours à la victime : capture du paiement, adresse destinataire copiée (pas recopiée), date et heure, plateforme utilisée pour acheter, captures du faux site et des conversations. Sa propre plateforme peut fournir le txid exact. Dites-lui de ne plus rien payer.",
      },
      {
        type: "cas",
        title: "le faux placement",
        text: "Une victime a versé 18 000 € en six fois sur « TradeMax Pro », un site qui affiche des gains de 40 %. Pour retirer, on lui demande 3 000 € de « taxes ». Elle a acheté des USDT sur une plateforme française et les a envoyés à l'adresse indiquée par le site.",
        question: "Par où commencer, et que faire en priorité ?",
        answer:
          "Récupérer l'**adresse Tron** fournie par le site et les **txid** des six envois (historique de la plateforme de la victime). Ouvrir l'adresse dans Kryptoflux : si des USDT y sont encore, **demander le gel en urgence** (page <</requisition|Réquisition>>). Puis suivre les sorties jusqu'à une plateforme. Dire à la victime de ne **rien payer de plus** : les « taxes » font partie de l'escroquerie.",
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
        q: "Les jetons d'une victime ont été vidés sans qu'elle envoie rien. Que chercher sur l'explorateur ?",
        options: ["Un mélangeur", "Une transaction « approve » et l'adresse autorisée", "Un pont"],
        answer: 1,
        why: "Elle a signé une autorisation sur un faux site : l'adresse autorisée (« spender ») est le point de départ.",
      },
      {
        q: "Un « cabinet d'avocats » propose à la victime de récupérer ses fonds contre 2 000 € de frais. C'est…",
        options: ["Une démarche normale", "Probablement une seconde escroquerie", "Une procédure judiciaire"],
        answer: 1,
        why: "Les fausses récupérations visent les victimes déjà escroquées ; personne ne garantit une récupération contre paiement d'avance.",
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
    slug: "explorateurs",
    title: "Explorateurs et outils d'analyse",
    minutes: 5,
    summary:
      "Blockchair, mempool.space, Etherscan, BscScan, DeBank, Arkham : quoi chercher où, et avec quelles précautions.",
    blocks: [
      {
        type: "p",
        text: "Un [[explorateur]] affiche la blockchain de façon lisible : on y cherche une adresse, un [[txid]], un bloc ou un jeton. Kryptoflux en interroge plusieurs pour vous ; les connaître permet de vérifier, et de couvrir les réseaux que l'outil ne gère pas.",
      },
      {
        type: "table",
        head: ["Outil", "Réseaux", "Usage"],
        rows: [
          [
            "Blockchair",
            "Multi-réseaux (Bitcoin, Dogecoin, Bitcoin Cash, Zcash…)",
            "Recherche par adresse, txid ou bloc ; montants, entrées, sorties, frais, date, confirmations.",
          ],
          [
            "mempool.space",
            "Bitcoin",
            "Transactions en attente, blocs, niveau des frais ; détail d'une transaction (taille, taux en sat/vB, statut).",
          ],
          [
            "Etherscan",
            "Ethereum",
            "Adresse, transaction, jeton, contrat, bloc ; champs From, To, Value et Token Transfers.",
          ],
          [
            "BscScan",
            "BNB Smart Chain",
            "Même présentation qu'Etherscan, monnaie BNB. Kryptoflux en lit les soldes et les transactions par txid ; pour l'historique complet d'une adresse, passez par BscScan.",
          ],
          [
            "Solana Explorer",
            "Solana",
            "Explorateur officiel du réseau : adresse, transaction (« signature »), comptes de jetons.",
          ],
          [
            "XRPL Explorer",
            "XRP Ledger",
            "Explorateur de la fondation XRPL (livenet.xrpl.org) : compte, transaction, tag de destination.",
          ],
          ["Tonviewer", "TON", "Adresse, transaction, jetons (USDT) et commentaires des paiements."],
          [
            "DeBank",
            "Ethereum et réseaux EVM",
            "Vue d'ensemble d'une adresse sur tous les réseaux EVM : jetons, valeur, positions DeFi.",
          ],
          ["Arkham", "Multi-réseaux", "Analyse et graphe (Visualizer), étiquettes d'entités. Compte nécessaire."],
        ],
      },
      { type: "h", text: "Lire la fiche d'une adresse" },
      {
        type: "p",
        text: "Quel que soit l'explorateur, la fiche d'une adresse donne à peu près les mêmes informations, et chacune raconte quelque chose :",
      },
      {
        type: "list",
        items: [
          "**Le solde** : ce que l'adresse détient au moment de la consultation. Un solde non nul chez l'escroc, c'est peut-être une saisie ou un gel possible.",
          "**Le total reçu et le total envoyé** : l'ordre de grandeur de l'activité. Une adresse qui a reçu des millions n'est pas celle d'un particulier.",
          "**Le nombre de transactions** : quelques-unes pour une adresse jetable, des milliers ou des millions pour une plateforme ou un service.",
          "**La première et la dernière activité** : une adresse créée la veille du premier versement de la victime, et vidée le lendemain du dernier, a sans doute été créée pour l'escroquerie.",
          "**Les jetons détenus** (Ethereum, Tron…) : USDT, USDC et autres, chacun avec son contrat.",
          "**L'étiquette** éventuelle (« Binance 14 », « Tornado Cash ») : une attribution par l'explorateur, à vérifier.",
        ],
      },
      { type: "h", text: "Lire une transaction Ethereum" },
      {
        type: "diagram",
        id: "eth-tx",
        caption:
          "Sur un envoi d'USDT, « To » désigne le contrat du jeton : le vrai destinataire est dans « Token Transfers ».",
      },
      {
        type: "list",
        items: [
          "**From** : l'adresse qui envoie (et paie les frais).",
          "**To** : le destinataire, ou le [[contrat]] appelé (« Interacted With »). Pour un envoi d'USDT, To est le contrat USDT.",
          "**Value** : l'ETH envoyé. Souvent 0 pour un transfert de jeton.",
          "**Token Transfers** : les jetons réellement déplacés, avec expéditeur, destinataire et montant. C'est souvent là qu'est l'information utile.",
        ],
      },
      { type: "h", text: "DeBank : où sont passés les fonds ?" },
      {
        type: "p",
        text: "DeBank additionne pour une adresse 0x… les jetons détenus sur chaque réseau EVM, leur valeur et le total, ainsi que les positions [[defi|DeFi]] : [[pool-liquidite|pools de liquidité]], [[staking|staking]], prêts (Uniswap, Aave…). Son historique montre les swaps, transferts et interactions avec des protocoles. Il révèle des fonds qu'un simple solde ne montre pas.",
      },
      { type: "h", text: "Arkham : graphe et étiquettes" },
      {
        type: "p",
        text: "Arkham attribue des adresses à des entités (plateformes, services, personnalités) et les dessine dans un graphe, le Visualizer. Ses [[etiquette|étiquettes]] sont des informations de tiers : comme toute étiquette, une piste à vérifier, à citer avec sa source, et à confirmer par réquisition.",
      },
      {
        type: "note",
        tone: "attention",
        text: "Chercher une adresse sur un site tiers lui révèle votre recherche (et votre adresse IP) ; certains suspects surveillent leurs adresses. Kryptoflux interroge les sources depuis son serveur, sans votre appareil. Sur les sites tiers, privilégiez un poste et une connexion de service, et ne vous connectez jamais avec un compte personnel.",
      },
      {
        type: "note",
        tone: "retenir",
        text: "Croisez au moins deux sources pour un élément important, et notez dans le procès-verbal l'outil consulté, la date et l'heure UTC.",
      },
    ],
    quiz: [
      {
        q: "Un envoi d'USDT sur Ethereum affiche Value = 0 ETH. Où lire le montant ?",
        options: ["Nulle part : il n'y a rien eu", "Dans « Token Transfers »", "Dans le numéro de bloc"],
        answer: 1,
        why: "Le jeton se déplace via son contrat ; Value ne concerne que l'ETH.",
      },
      {
        q: "Les fonds semblent avoir disparu d'une adresse 0x… sans transfert vers une personne. Quel outil peut montrer des positions DeFi ?",
        options: ["mempool.space", "DeBank", "Blockchair pour Bitcoin"],
        answer: 1,
        why: "DeBank affiche les positions (pools, staking, prêts) des adresses EVM.",
      },
      {
        q: "Une étiquette Arkham indique « Binance Hot Wallet ». C'est…",
        options: [
          "Une preuve suffisante",
          "Une information de tiers à vérifier et à confirmer par réquisition",
          "Une donnée inscrite dans la blockchain",
        ],
        answer: 1,
        why: "Les attributions sont indicatives : seule la réponse de la plateforme confirme.",
      },
    ],
  },
  {
    slug: "outils",
    title: "Les outils à disposition",
    minutes: 5,
    summary: "Ce que fait Kryptoflux, et les autres ressources : explorateurs, listes, services spécialisés.",
    blocks: [
      { type: "h", text: "Kryptoflux" },
      {
        type: "list",
        items: [
          "<</recherche|Recherche>> d'une adresse ou d'un txid, avec détection automatique du réseau.",
          "Fiche d'adresse : solde, valeur en euros, transactions, [[etiquette|étiquettes]] publiques, sanctions [[ofac|OFAC]].",
          "<</dossiers|Dossiers>> : journal de chaque consultation avec la [[reponse-brute|réponse brute]] et son empreinte, export du dossier, CSV et rapport PDF.",
          "<</graphe|Graphe>> des flux avec niveaux de certitude.",
          "<</requisition|Réquisition>> pré-remplie et annuaire des canaux officiels.",
        ],
      },
      { type: "h", text: "Les explorateurs publics" },
      {
        type: "p",
        text: "mempool.space et Blockchair (Bitcoin, Dogecoin, Bitcoin Cash, Zcash), litecoinspace.org (Litecoin), Blockscout et Etherscan (Ethereum et réseaux compatibles), Snowtrace (Avalanche), BscScan (BNB Chain), Tronscan (Tron), Solana Explorer (Solana), XRPL Explorer (XRP), Tonviewer (TON), DeBank et Arkham pour l'analyse. Chaque fiche Kryptoflux renvoie vers l'explorateur pour vérification croisée. Détail dans le chapitre <</cours/explorateurs|Explorateurs et outils d'analyse>>.",
      },
      { type: "h", text: "Les listes publiques" },
      {
        type: "p",
        text: "Liste des sanctions du Trésor américain (OFAC), étiquettes communautaires d'adresses de plateformes et de services. Elles sont incomplètes et parfois fausses : une étiquette est une piste, jamais une preuve.",
      },
      { type: "h", text: "Les outils professionnels et les services spécialisés" },
      {
        type: "p",
        text: "Des [[outils-analyse|logiciels commerciaux d'analyse de blockchain]] (Chainalysis, TRM Labs, Elliptic, Crystal…) disposent de bases d'attribution bien plus larges et de traçage automatique. Ils sont en général accessibles via les unités spécialisées : référent cyber de votre groupement, antennes et services du commandement du ministère de l'Intérieur dans le cyberespace (ComCyber-MI). En cas de saisie d'actifs, l'Agrasc accompagne la gestion des crypto-actifs saisis.",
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
        options: [
          "Tout suivre à la main",
          "Solliciter un service spécialisé avec le dossier exporté",
          "Classer l'affaire",
        ],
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
          "**Copier-coller**, jamais recopier : un seul caractère faux désigne une autre adresse, qui existe peut-être et appartient à quelqu'un d'autre. Les derniers caractères de la plupart des adresses servent de [[somme-controle|somme de contrôle]] (ils sont calculés à partir des autres) : Kryptoflux la vérifie et signale une adresse mal recopiée.",
          "**Comparer l'adresse entière**, pas seulement le début et la fin : c'est exactement ce que les escrocs exploitent avec les adresses pièges.",
          "**Tout dater en UTC** et citer le txid : une heure sans fuseau est ambiguë, un txid ne l'est jamais.",
          "**Distinguer constaté et déduit** (établi / probable / hypothèse) : c'est ce qui rend le travail opposable devant un juge.",
          "**Ne jamais envoyer de fonds** vers une adresse suspecte, même un centime « pour tester » : c'est une interaction visible par l'escroc, qui peut l'alerter, et l'adresse de l'enquêteur entre dans son historique.",
          "**Rester discret** : consulter une adresse sur un site tiers peut être vu par ce site, et certains suspects surveillent leurs adresses. Kryptoflux interroge les sources depuis son serveur.",
          "**Exporter régulièrement le dossier** : il n'est enregistré que dans l'appareil, et un téléphone perdu ou réinitialisé l'emporte avec lui.",
          "**Agir vite** : des USDT encore présents peuvent être gelés, mais ils peuvent partir dans l'heure. Le gel d'abord, le traçage complet ensuite.",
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
      {
        type: "cards",
        items: [
          { front: "Copier-coller", back: "Jamais recopier une adresse à la main." },
          { front: "UTC", back: "Toutes les heures du procès-verbal en UTC, avec le txid." },
          { front: "Certitude", back: "Établi, probable ou hypothèse : toujours le dire." },
          { front: "0 test", back: "Ne jamais envoyer de fonds, même un centime." },
          { front: "Exporter", back: "Le dossier n'existe que dans l'appareil : l'exporter souvent." },
          { front: "Vite", back: "Des USDT présents peuvent être gelés… ou partir dans l'heure." },
        ],
      },
    ],
    quiz: [
      {
        q: "Pour vérifier qu'une adresse est active, peut-on lui envoyer un centime ?",
        options: [
          "Oui, c'est sans risque",
          "Non : c'est une interaction visible qui peut alerter le suspect",
          "Oui, si c'est de l'USDT",
        ],
        answer: 1,
        why: "Toute transaction est publique ; le suspect la verra et pourra déplacer ses fonds.",
      },
      {
        q: "Où est enregistré un dossier Kryptoflux ?",
        options: [
          "Sur un serveur de la gendarmerie",
          "Uniquement dans l'appareil : il faut l'exporter",
          "Dans la blockchain",
        ],
        answer: 1,
        why: "Le dossier est local ; l'export en fichier sert de sauvegarde et de pièce jointe.",
      },
    ],
  },
];

const ALL: Chapter[] = [...BASE_CHAPTERS, ...MORE_CHAPTERS];
const BY_SLUG = new Map(ALL.map((c) => [c.slug, c]));

/** Chapitres dans l'ordre des parties : c'est l'ordre de lecture (précédent, suivant, numéro). */
export const COURSE: Chapter[] = PARTS.flatMap((p) =>
  p.slugs.map((slug) => {
    const c = BY_SLUG.get(slug);
    if (!c) throw new Error(`Chapitre inconnu dans PARTS : ${slug}`);
    return c;
  }),
);

export const COURSE_BY_SLUG: Record<string, Chapter> = Object.fromEntries(COURSE.map((c) => [c.slug, c]));

export type Inline =
  | { t: "text"; v: string }
  | { t: "bold"; v: string }
  /** Terme du lexique ; bold si le libellé est écrit en gras ([[id|**texte**]]). */
  | { t: "term"; id: string; v: string; bold?: boolean }
  | { t: "link"; href: string; v: string }
  /** Source externe (texte de loi, règlement, autorité) : registre src/lib/help/sources.ts. */
  | { t: "source"; id: string; v: string };

/** Découpe un texte du cours en morceaux : texte, gras, terme du lexique, lien interne, source. */
export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|<<(\/[^|>]*|src:[a-z0-9-]+)\|([^>]+)>>|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    if (m.index > last) out.push({ t: "text", v: s.slice(last, m.index) });
    if (m[1]) {
      const b = m[2]?.match(/^\*\*(.+)\*\*$/);
      out.push(b ? { t: "term", id: m[1], v: b[1], bold: true } : { t: "term", id: m[1], v: m[2] ?? "" });
    } else if (m[3]?.startsWith("src:")) out.push({ t: "source", id: m[3].slice(4), v: m[4] });
    else if (m[3]) out.push({ t: "link", href: m[3], v: m[4] });
    else out.push({ t: "bold", v: m[5] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: "text", v: s.slice(last) });
  return out;
}

/** Tous les textes d'un chapitre (pour les tests). */
export function chapterTexts(c: Chapter): string[] {
  return c.blocks.flatMap((b) => {
    switch (b.type) {
      case "list":
        return b.items;
      case "table":
        return [...b.head, ...b.rows.flat()];
      case "diagram":
        return [b.caption];
      case "video":
        return [b.title];
      case "cards":
        return b.items.flatMap((x) => [x.front, x.back]);
      case "cas":
        return [b.title, b.text, b.question, b.answer];
      case "chiffres":
        return b.items.flatMap((x) => [x.value, x.label]);
      case "checklist":
        return [b.title, ...b.items];
      default:
        return [b.text];
    }
  });
}
