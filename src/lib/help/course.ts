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
export const BASE_DIAGRAM_IDS = ["registre", "cles", "utxo", "parcours", "evm", "melangeur", "gel", "eth-tx", "cex-dex"] as const;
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
export const DIAGRAM_IDS = [...BASE_DIAGRAM_IDS, ...MORE_DIAGRAM_IDS] as const;
export type DiagramId = (typeof DIAGRAM_IDS)[number];
export type MoreDiagramId = (typeof MORE_DIAGRAM_IDS)[number];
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
  { title: "Les bases", text: "Monnaie, registre, chiffrement, réseaux, jetons", tone: "primary", slugs: ["cryptomonnaie", "blockchain", "chiffrement", "blockchains", "jetons"] },
  { title: "Bitcoin, Ethereum et DeFi", text: "Minage, contrats, gas, ponts, NFT", tone: "probable", slugs: ["bitcoin", "ethereum", "defi-nft"] },
  { title: "Portefeuilles et transactions", text: "Clés, logiciels, lecture d'une transaction", tone: "hypothese", slugs: ["portefeuilles", "cles-adresses", "logiciels-portefeuille", "transactions"] },
  { title: "Enquêter", text: "Méthode, plateformes, obstacles, escroqueries, perquisition", tone: "out", slugs: ["tracage", "plateformes", "obstacles", "arnaques", "enquete", "perquisition"] },
  { title: "Droit et saisie", text: "Cadre juridique, saisie et confiscation avec l'Agrasc", tone: "danger", slugs: ["cadre-juridique", "saisie"] },
  { title: "Outils et réflexes", text: "Explorateurs, outils, bonnes pratiques", tone: "in", slugs: ["explorateurs", "outils", "bonnes-pratiques"] },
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
      {
        type: "chiffres",
        items: [
          { value: "2009", label: "naissance du bitcoin, la première cryptomonnaie" },
          { value: "24 h/24", label: "les paiements ne s'arrêtent jamais, même le week-end" },
          { value: "≈ 10 min", label: "pour envoyer des bitcoins à l'autre bout du monde" },
          { value: "0", label: "banque pour bloquer ou annuler un paiement" },
        ],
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
        text: "C'est le grand paradoxe pour l'enquêteur : **on voit tout l'argent, mais on ne sait pas à qui il appartient**. Le travail consiste à suivre les fonds jusqu'à un point où une identité est connue : le plus souvent une [[plateforme]], qui a vérifié l'identité de ses clients.",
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
      {
        type: "cas",
        title: "le premier réflexe",
        text: "Une victime raconte avoir acheté 5 000 € de bitcoins sur une plateforme française, puis les avoir envoyés à un « conseiller » rencontré en ligne. Elle n'a qu'une capture d'écran de l'envoi.",
        question: "Qu'est-ce qui, sur cette capture, permet de commencer l'enquête ?",
        answer: "L'**adresse destinataire** et, si elle figure, l'**identifiant de transaction** (txid). Avec l'un des deux, tout le parcours des fonds devient lisible dans le registre public. La plateforme française de la victime pourra aussi confirmer l'envoi par réquisition.",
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
      { type: "diagram", id: "registre", caption: "Des blocs enchaînés : chacun porte l'empreinte du précédent, ce qui rend le registre infalsifiable." },
      {
        type: "chiffres",
        items: [
          { value: "10 min", label: "un bloc Bitcoin" },
          { value: "2 min 30", label: "un bloc Litecoin" },
          { value: "12 s", label: "un bloc Ethereum" },
          { value: "3 s", label: "un bloc Tron" },
        ],
      },
      { type: "h", text: "Les confirmations" },
      {
        type: "p",
        text: "Une transaction envoyée mais pas encore dans un bloc est « en attente ». Une fois incluse, elle a une [[confirmation|confirmation]] ; chaque nouveau bloc ajouté ensuite en ajoute une. Au-delà de quelques confirmations, la transaction est considérée comme définitive.",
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
      { type: "h", text: "Qui écrit les blocs ?" },
      {
        type: "p",
        text: "Personne n'est « propriétaire » du registre. Des milliers de [[noeud|nœuds]] (ordinateurs) en gardent chacun une copie et vérifient chaque transaction. Les transactions envoyées attendent d'abord dans la [[mempool|mempool]], puis sont regroupées dans un bloc. Chaque bloc est scellé par une empreinte ([[hachage|hachage]]) qui dépend de tout son contenu et du bloc précédent : modifier une seule ligne casserait toute la suite.",
      },
      {
        type: "table",
        head: ["", "Preuve de travail (PoW)", "Preuve d'enjeu (PoS)"],
        rows: [
          ["Blockchains", "Bitcoin, Litecoin", "Ethereum (et la plupart des réseaux récents)"],
          ["Qui ajoute les blocs ?", "Les mineurs ([[minage|minage]])", "Les [[validateur|validateurs]]"],
          ["Ce qu'ils engagent", "De l'électricité et des machines", "De la monnaie bloquée en garantie"],
          ["Leur rémunération", "Monnaie neuve + frais", "Récompenses + frais"],
        ],
      },
      {
        type: "p",
        text: "Pour l'enquêteur, la différence compte peu : dans les deux cas, une transaction incluse dans un bloc est publique et définitive. Voir [[pow]] et [[pos]].",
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
      {
        q: "Une transaction est « dans la mempool ». Cela signifie…",
        options: ["Qu'elle est définitive", "Qu'elle attend d'être incluse dans un bloc", "Qu'elle a été bloquée par la police"],
        answer: 1,
        why: "La mempool est la salle d'attente : la transaction n'a encore aucune confirmation.",
      },
    ],
  },
  {
    slug: "blockchains",
    title: "Les principales blockchains",
    minutes: 7,
    summary: "Bitcoin, Ethereum et ses réseaux compatibles, Tron, Solana, Litecoin, Monero : reconnaître chacune.",
    blocks: [
      {
        type: "p",
        text: "Il existe des milliers de cryptomonnaies, mais une poignée de blockchains concentre l'essentiel des affaires. Chacune a son format d'adresse : Kryptoflux le reconnaît seul quand vous collez une adresse.",
      },
      {
        type: "table",
        head: ["Blockchain", "Monnaie", "Adresses", "Ce qu'il faut savoir"],
        rows: [
          ["Bitcoin", "BTC", "1…, 3…, bc1q…, bc1p…", "La plus ancienne (2009). Rançongiciels, sextorsion, [[darknet]]."],
          ["Ethereum", "ETH", "0x + 40 caractères", "Héberge des jetons (USDT, USDC…) et des contrats."],
          ["Base, Arbitrum, Polygon, BNB Chain", "ETH, [[pol|POL]] ou BNB", "0x… (même format)", "Réseaux « compatibles Ethereum » : une même adresse peut exister sur chacun."],
          ["Tron", "TRX", "T + 33 caractères", "Frais très bas : réseau favori pour l'USDT des escroqueries."],
          ["[[solana|Solana]]", "SOL", "32 à 44 caractères (lettres et chiffres)", "Jetons spéculatifs (« memecoins ») et leurs arnaques ; USDT et USDC aussi, gelables par l'émetteur."],
          ["Litecoin", "LTC", "L…, M…, ltc1…", "Proche de Bitcoin, plus rapide."],
          ["Monero", "XMR", "4… ou 8…, 95 caractères", "Conçue pour être intraçable : montants et adresses cachés."],
        ],
      },
      { type: "h", text: "Les réseaux compatibles Ethereum" },
      {
        type: "p",
        text: "Une adresse 0x… n'indique pas son réseau : la même suite de caractères peut avoir des fonds sur Ethereum, Base, Arbitrum, Polygon, BNB Chain (et d'autres). Sur une fiche Ethereum, Kryptoflux propose de basculer vers les autres réseaux : vérifiez-les tous. Voir [[reseau-evm]].",
      },
      { type: "diagram", id: "evm", caption: "La même adresse 0x… peut détenir des fonds différents sur chaque réseau compatible Ethereum." },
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
      {
        type: "cas",
        title: "quel réseau ?",
        text: "Le message d'un escroc indique : « Envoyez les USDT à TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE ».",
        question: "Sur quelle blockchain chercher ?",
        answer: "L'adresse commence par **T** et compte 34 caractères : c'est **Tron**. Les USDT sont donc des [[trc20|USDT TRC-20]]. Collez-la dans la <</recherche|recherche>> : Kryptoflux le reconnaît seul.",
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
      { type: "diagram", id: "gel", caption: "L'émetteur d'un stablecoin peut bloquer une adresse : les jetons qui s'y trouvent ne bougent plus." },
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
      { type: "h", text: "Contrats, gas et finance décentralisée" },
      {
        type: "p",
        text: "Un [[contrat]] (« smart contract ») est un programme déposé dans la blockchain qui s'exécute tout seul : il gère un jeton, un échange, un prêt… La machine qui les exécute sur Ethereum s'appelle l'EVM ; les réseaux qui reprennent cette machine (Base, Arbitrum, Polygon, BNB Chain…) sont dits « compatibles EVM » : c'est pour cela que la même adresse 0x… existe sur tous ([[reseau-evm]]).",
      },
      {
        type: "p",
        text: "Chaque opération consomme du [[gas|gas]] : plus elle est complexe (un swap plutôt qu'un simple envoi), plus elle coûte. Le gas se paie dans la monnaie du réseau.",
      },
      {
        type: "list",
        items: [
          "[[swap|Swap]] : échanger directement un jeton contre un autre (ex. ETH → USDC) sur une plateforme décentralisée comme Uniswap.",
          "[[pool-liquidite|Pool de liquidité]] : réserve de deux jetons déposée dans un contrat, qui rend les swaps possibles.",
          "[[staking|Staking]] : immobiliser des fonds pour toucher une rémunération.",
        ],
      },
      {
        type: "note",
        tone: "terrain",
        text: "Des fonds qui « disparaissent » d'une adresse sans aller vers une autre personne ont peut-être été placés dans la [[defi|DeFi]] (pool, staking, prêt). Ils ne figurent plus dans le solde mais restent au suspect : un outil comme DeBank affiche ces positions (voir le chapitre <</cours/explorateurs|Explorateurs et outils d'analyse>>).",
      },
      {
        type: "cards",
        items: [
          { front: "USDT", back: "Stablecoin de Tether, ≈ 1 $. Peut être [[gel|gelé]] par Tether." },
          { front: "USDC", back: "Stablecoin de Circle, ≈ 1 $. Peut aussi être gelé." },
          { front: "Contrat", back: "Programme inscrit dans la blockchain qui gère un jeton ou un service." },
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
      {
        q: "Pourquoi une même adresse 0x… peut-elle avoir des fonds sur Ethereum et sur Polygon ?",
        options: ["Parce que c'est une erreur", "Parce que ces réseaux sont compatibles EVM et utilisent le même format d'adresse", "Parce que Polygon copie Ethereum chaque nuit"],
        answer: 1,
        why: "Les réseaux compatibles EVM partagent le format d'adresse : la même clé contrôle la même adresse sur chacun.",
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
          "**La phrase de récupération** (12 ou 24 mots anglais, ou [[seed|seed]]) : elle permet de recréer toutes les clés d'un portefeuille sur n'importe quel appareil (détail au chapitre <</cours/cles-adresses|Des 12 mots aux adresses>>).",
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
          ["Exemples", "Compte Binance, Coinbase, Kraken…", "[[portefeuille-logiciel|Trust Wallet, MetaMask, Exodus]], [[portefeuille-materiel|Ledger, Trezor]]…"],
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
        text: "En perquisition, cherchez : applications de portefeuille sur les téléphones, extensions de navigateur, clés matérielles, papiers ou plaques métalliques avec 12 ou 24 mots, gestionnaires de mots de passe. Ne transférez jamais de fonds sans protocole validé et sans un portefeuille de saisie de l'État : rapprochez-vous de votre référent et de l'Agrasc.",
      },
      {
        type: "cas",
        title: "perquisition",
        text: "Dans un tiroir, vous trouvez une plaque métallique gravée de 24 mots anglais, et sur le bureau un petit boîtier USB marqué « Ledger ».",
        question: "Qu'avez-vous trouvé, et quelle précaution prendre ?",
        answer: "Une **phrase de récupération** et un **portefeuille matériel** : ensemble, ils donnent accès aux fonds. Placez-les sous scellé, photographiez sans diffuser, ne tapez jamais les mots sur un site ou une application, et faites appel à votre référent et à l'Agrasc avant tout transfert.",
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
    minutes: 9,
    summary: "Comment une phrase de récupération donne des clés puis des adresses, et reconnaître les formats d'adresse Bitcoin.",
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
      { type: "diagram", id: "arbre", caption: "Une seule phrase engendre un arbre : clés étendues, puis autant de paires de clés et d'adresses que nécessaire." },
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
        options: ["Oui, avec l'outil de Ian Coleman", "Non, le calcul ne marche que dans un sens", "Oui, en requérant le réseau Bitcoin"],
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
        options: ["Sur iancoleman.io depuis votre téléphone", "Dans un outil hors ligne, sur un poste déconnecté, selon le protocole", "Dans un moteur de recherche"],
        answer: 1,
        why: "Une phrase saisie en ligne peut être captée : les fonds seraient perdus.",
      },
    ],
  },
  {
    slug: "logiciels-portefeuille",
    title: "Les logiciels de portefeuille",
    minutes: 7,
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
          ["Electrum", "Bitcoin uniquement", "Ordinateur", "Créer, restaurer depuis une phrase, voir clés et adresses, envoyer, signer, multisignature."],
          ["Sparrow", "Bitcoin uniquement", "Ordinateur", "Vue détaillée : entrées, sorties, UTXO, frais, chemins de dérivation, signatures. Niveau intermédiaire à avancé."],
          ["MetaMask", "Ethereum et réseaux EVM", "Extension de navigateur, téléphone", "Comptes, jetons, ajout de réseaux, connexion aux applications DeFi, signature."],
          ["Rabby", "Ethereum et réseaux EVM", "Extension de navigateur", "Proche de MetaMask, affiche d'emblée les soldes sur plusieurs réseaux."],
        ],
      },
      { type: "h", text: "Electrum : la limite d'adresses" },
      {
        type: "p",
        text: "Un portefeuille n'affiche que les adresses qu'il a déjà utilisées, plus une petite réserve (20 par défaut, la « gap limit »). Si le suspect a créé beaucoup d'adresses, certaines peuvent ne pas apparaître. Dans la console d'Electrum (menu Affichage → Console), la commande wallet.change_gap_limit(100) fait afficher les 100 premières adresses.",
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
          { front: "Electrum", back: "Bitcoin uniquement, sur ordinateur. Console : limite d'adresses, clé maîtresse." },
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
        options: ["Pour augmenter les frais", "Pour afficher davantage d'adresses du portefeuille", "Pour bloquer le portefeuille"],
        answer: 1,
        why: "Par défaut, seules 20 adresses d'avance sont affichées ; on peut en manquer.",
      },
      {
        q: "Une xpub permet…",
        options: ["De dépenser les fonds", "De voir toutes les adresses et l'historique sans pouvoir dépenser", "De retrouver la phrase de récupération"],
        answer: 1,
        why: "C'est une clé publique étendue : lecture seule.",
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
      { type: "diagram", id: "utxo", caption: "Une transaction Bitcoin : des entrées entières, une sortie vers le destinataire et la monnaie rendue." },
      { type: "video", id: "video-transaction", title: "Une transaction bitcoin, pas à pas" },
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
        text: "Sur Bitcoin, un solde n'est pas un nombre inscrit quelque part : c'est la somme des [[utxo|UTXO]], les montants reçus et pas encore dépensés. Une transaction consomme des UTXO entiers et en crée de nouveaux.",
      },
      {
        type: "p",
        text: "Les frais se mesurent en [[sat-vb|sat/vB]] (satoshis par unité de taille). Sur mempool.space, une transaction affiche : entrées, sorties, montants, frais, taille et poids, taux de frais, bloc et statut. Un taux très élevé trahit souvent une personne pressée de déplacer les fonds.",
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
    minutes: 10,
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
      { type: "diagram", id: "parcours", caption: "Saut après saut, chaque flèche est qualifiée : établi, probable ou hypothèse, jusqu'à une plateforme ou un point de rupture." },
      { type: "video", id: "video-escroquerie", title: "Le trajet de l'argent d'une escroquerie" },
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
        answer: "Les trois flux vers X sont **établis** (ils sont dans la blockchain). Que X appartienne au même réseau d'escrocs est **probable** : c'est un point de regroupement. Suivez la sortie de X : c'est souvent là que les fonds partent vers une plateforme. Pensez aussi à rapprocher les procédures.",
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
      {
        q: "Un outil d'analyse regroupe 40 adresses dans un même « cluster ». C'est…",
        options: ["Une preuve qu'elles appartiennent à la même personne", "Une déduction à qualifier et à confirmer", "Une information de la blockchain elle-même"],
        answer: 1,
        why: "Le regroupement repose sur des indices ; il doit être confirmé par d'autres éléments.",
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
        text: "Une [[plateforme]] (Binance, Coinbase, Kraken, OKX…) permet d'acheter et vendre des cryptomonnaies contre des euros. Pour cela, elle vérifie l'identité de ses clients (« KYC ») et relie leur compte à un compte bancaire.",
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
      { type: "diagram", id: "cex-dex", caption: "Plateforme centralisée : une société à requérir. Plateforme décentralisée : un programme, sans identité." },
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
    minutes: 8,
    summary: "Les techniques qui cassent la piste, et comment les reconnaître.",
    blocks: [
      {
        type: "table",
        head: ["Technique", "Principe", "Ce qu'on peut faire"],
        rows: [
          ["[[melangeur|Mélangeur]] ([[tornado-cash|Tornado Cash]], etc.)", "Des fonds de nombreuses personnes sont mis en commun puis redistribués", "Noter l'entrée, chercher des sorties de mêmes montants et dates : hypothèse seulement"],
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
      { type: "diagram", id: "melangeur", caption: "Un mélangeur mêle les fonds de nombreuses personnes : le lien entre entrée et sortie est cassé." },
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
          "**Empoisonnement d'adresse** : l'escroc envoie un montant nul depuis une adresse [[sosie|piège]] ; la victime la recopie dans son historique lors du paiement suivant.",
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
      {
        type: "cas",
        title: "le faux placement",
        text: "Une victime a versé 18 000 € en six fois sur « TradeMax Pro », un site qui affiche des gains de 40 %. Pour retirer, on lui demande 3 000 € de « taxes ». Elle a acheté des USDT sur une plateforme française et les a envoyés à l'adresse indiquée par le site.",
        question: "Par où commencer, et que faire en priorité ?",
        answer: "Récupérer l'**adresse Tron** fournie par le site et les **txid** des six envois (historique de la plateforme de la victime). Ouvrir l'adresse dans Kryptoflux : si des USDT y sont encore, **demander le gel en urgence** (page <</requisition|Réquisition>>). Puis suivre les sorties jusqu'à une plateforme. Dire à la victime de ne **rien payer de plus** : les « taxes » font partie de l'escroquerie.",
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
    slug: "explorateurs",
    title: "Explorateurs et outils d'analyse",
    minutes: 8,
    summary: "Blockchair, mempool.space, Etherscan, BscScan, DeBank, Arkham : quoi chercher où, et avec quelles précautions.",
    blocks: [
      {
        type: "p",
        text: "Un [[explorateur]] affiche la blockchain de façon lisible : on y cherche une adresse, un [[txid]], un bloc ou un jeton. Kryptoflux en interroge plusieurs pour vous ; les connaître permet de vérifier, et de couvrir les réseaux que l'outil ne gère pas.",
      },
      {
        type: "table",
        head: ["Outil", "Réseaux", "Usage"],
        rows: [
          ["Blockchair", "Multi-réseaux (surtout Bitcoin)", "Recherche par adresse, txid ou bloc ; montants, entrées, sorties, frais, date, confirmations."],
          ["mempool.space", "Bitcoin", "Transactions en attente, blocs, niveau des frais ; détail d'une transaction (taille, taux en sat/vB, statut)."],
          ["Etherscan", "Ethereum", "Adresse, transaction, jeton, contrat, bloc ; champs From, To, Value et Token Transfers."],
          ["BscScan", "BNB Smart Chain", "Même présentation qu'Etherscan, monnaie BNB. Kryptoflux en lit les soldes et les transactions par txid ; pour l'historique complet d'une adresse, passez par BscScan."],
          ["Solana Explorer", "Solana", "Explorateur officiel du réseau : adresse, transaction (« signature »), comptes de jetons."],
          ["DeBank", "Ethereum et réseaux EVM", "Vue d'ensemble d'une adresse sur tous les réseaux EVM : jetons, valeur, positions DeFi."],
          ["Arkham", "Multi-réseaux", "Analyse et graphe (Visualizer), étiquettes d'entités. Compte nécessaire."],
        ],
      },
      { type: "h", text: "Lire une transaction Ethereum" },
      { type: "diagram", id: "eth-tx", caption: "Sur un envoi d'USDT, « To » désigne le contrat du jeton : le vrai destinataire est dans « Token Transfers »." },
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
        options: ["Une preuve suffisante", "Une information de tiers à vérifier et à confirmer par réquisition", "Une donnée inscrite dans la blockchain"],
        answer: 1,
        why: "Les attributions sont indicatives : seule la réponse de la plateforme confirme.",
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
        text: "mempool.space et Blockchair (Bitcoin), litecoinspace.org (Litecoin), Blockscout et Etherscan (Ethereum et réseaux compatibles), BscScan (BNB Chain), Tronscan (Tron), Solana Explorer (Solana), DeBank et Arkham pour l'analyse. Chaque fiche Kryptoflux renvoie vers l'explorateur pour vérification croisée. Détail dans le chapitre <</cours/explorateurs|Explorateurs et outils d'analyse>>.",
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
    }
    else if (m[3]?.startsWith("src:")) out.push({ t: "source", id: m[3].slice(4), v: m[4] });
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
