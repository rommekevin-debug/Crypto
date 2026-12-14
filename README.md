# Kryptoflux — traçage de fonds crypto en sources ouvertes

Outil web qui suit des fonds de transaction en transaction à partir d'une adresse de portefeuille. Il n'utilise que des sources ouvertes et gratuites. Il s'utilise **depuis un téléphone ou un ordinateur, avec une simple adresse internet** : rien à installer.

> Document d'aide à l'analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être confirmées par réquisition.

## État d'avancement

| Phase | Contenu | État |
|---|---|---|
| 1 | Recherche, fiche adresse, transactions Bitcoin et Ethereum (ETH, USDT, USDC, ERC-20) | ✅ |
| 1 bis | Dossiers enregistrés dans l'appareil, export et import en fichier, journal signé, accès libre ou par mot de passe | ✅ |
| 2 | Tron (TRX, USDT TRC-20), import des étiquettes (OFAC, listes libres), badges, alerte sanctions, étiquettes du dossier | ✅ |
| 3 | Graphe des flux, notes et niveaux de certitude sur les flux, aide pour débutants (tutoriel, lexique, explications au toucher) | ✅ |
| 4 | Rapport PDF et tableau CSV, avec empreinte SHA-256 signée et inscrite au journal | ✅ |
| 5 | Valeur en euros, recherche par txid, Litecoin, Dogecoin, Bitcoin Cash, Zcash (partie transparente), XRP, TON et réseaux compatibles Ethereum, Monero et adresses blindées reconnues, réquisition pré-remplie, points de rupture, suivi automatique, frise et image du graphe, surveillance d'adresses, cours débutant | ✅ |

---

## 1. Principe

- **Pour les utilisateurs** : ils ouvrent l'adresse du site (ex. `https://kryptoflux-xxxx.vercel.app`) sur un téléphone ou un ordinateur. Rien d'autre à faire.
- **Pour le responsable du site** : une mise en ligne **unique** sur Vercel (offre Hobby gratuite, environ 10 minutes, section 2). Ensuite, chaque modification du code est republiée automatiquement.
- **Aucune base de données.** Les dossiers sont enregistrés **dans l'appareil** de chaque utilisateur (stockage du navigateur). Ils sont sauvegardés et transmis sous forme de **fichier exporté** (section 3).
- Le serveur Vercel sert à trois choses :
  - interroger les blockchains à la place du navigateur, ce qui masque votre adresse IP aux sources et garde les clés secrètes ;
  - limiter le nombre de requêtes ;
  - **signer** chaque consultation, pour la rendre infalsifiable.

## 2. Mettre le site en ligne (une seule fois, environ 10 minutes)

1. Allez sur **vercel.com** et choisissez « Sign Up », puis **Hobby**. Connectez-vous avec GitHub.
2. Choisissez « Add New… → Project », puis importez le dépôt `crypto`. Autorisez Vercel à y accéder si on vous le demande.
3. Avant de déployer, ouvrez **Environment Variables** et ajoutez :

   | Nom | Valeur | |
   |---|---|---|
   | `APP_SECRET` | au moins 32 caractères aléatoires, par exemple générés par un gestionnaire de mots de passe | **obligatoire** |
   | `APP_PASSWORD` | mot de passe d'accès d'au moins 12 caractères | facultatif |
   | `TRONGRID_API_KEY` | votre clé gratuite TronGrid | recommandé |
   | `BLOCKSCOUT_API_KEY` | clé gratuite `proapi_…` (dev.blockscout.com) | nécessaire pour Arbitrum ; Base n'est accessible qu'avec une offre payante Blockscout |
   | `ETHERSCAN_API_KEY` | clé gratuite (compte sur etherscan.io, rubrique API Keys) | nécessaire pour Polygon |
   | `ANKR_API_KEY` | jeton gratuit (compte « Freemium » sur ankr.com, jeton de l'API avancée) | facultatif : ajoute l'historique des transactions sur BNB Chain |

   - **Sans `APP_PASSWORD`**, toute personne qui connaît l'adresse du site peut l'utiliser.
   - **Avec `APP_PASSWORD`**, le site demande ce mot de passe une fois par semaine et par appareil. Communiquez-le aux seules personnes autorisées.
   - **Ne changez plus `APP_SECRET`** une fois choisi : les journaux déjà signés ne seraient plus vérifiables.
   - Les autres variables sont décrites dans `.env.example`.
4. Touchez **Deploy**. Après environ une minute, Vercel donne l'adresse du site, du type `https://crypto-xxxx.vercel.app`. **C'est cette adresse qu'il faut partager.** Un nom plus lisible se choisit dans **Settings → Domains**, par exemple `kryptoflux.vercel.app` s'il est libre.
5. Facultatif : sur le téléphone, choisissez « Ajouter à l'écran d'accueil ». Le site s'ouvre alors comme une application, et iOS conserve mieux ses données.

**Branche publiée.** Vercel publie la branche principale (`main`). Pour publier une autre branche, fusionnez-la dans `main`, ou changez la branche publiée dans **Settings → Git → Production Branch**.

**Région.** Le fichier `vercel.json` fait exécuter le serveur à **Paris** (`cdg1`). L'offre Hobby n'autorise qu'une seule région.

## 3. Utilisation

- **Recherche** : collez une adresse **ou un identifiant de transaction (txid)**. La blockchain est détectée automatiquement (Bitcoin `1…`, `3…`, `bc1…` ; Litecoin `L…`, `M…`, `ltc1…` ; Dogecoin `D…`, `A…`, `9…` ; Bitcoin Cash `q…`, `p…` (avec ou sans `bitcoincash:` ; l'ancien format `1…` précédé de `bitcoincash:` est converti) ; Zcash transparent `t1…`, `t3…` ; Ethereum et réseaux compatibles `0x…` (Base, Arbitrum, Optimism, Polygon, Avalanche, BNB Chain) ; Tron `T…` ; Solana, 32 à 44 caractères ; XRP `r…` (une X-adresse `X…` est convertie en `r…`) ; TON `EQ…`, `UQ…` ou `0:…`, ramenés à la forme `EQ…`). La somme de contrôle est vérifiée : une faute de frappe est signalée (sauf sur Solana, dont les adresses n'en ont pas : une faute de frappe peut y donner une autre adresse valide).
  - Plusieurs éléments collés d'un coup (séparés par des espaces, virgules ou retours à la ligne) : une liste s'affiche, chaque élément s'ouvre dans un nouvel onglet.
  - Préfixe de réseau facultatif : `base:0x…`, `arbitrum:0x…`, `optimism:0x…`, `polygon:0x…`, `avalanche:0x…`, `bsc:0x…` (BNB Chain), `solana:…`, `litecoin:3…`. Sur une fiche Ethereum, des boutons permettent de vérifier la même adresse sur les autres réseaux.
  - **Monero : reconnu, non traçable.** Une adresse Monero (`4…` ou `8…`, 95 caractères ; adresse intégrée, 106 caractères ; ou QR `monero:…`) est reconnue, somme de contrôle vérifiée, et ouvre une fiche qui explique pourquoi rien n'est public et quelles pistes restent (entrée et sortie de Monero, plateforme d'achat, txid de la victime, matériel saisi). Un txid de 64 caractères introuvable sur Bitcoin, Tron et Litecoin est cherché sur Monero (`monero:` en préfixe pour l'y chercher directement) : date, bloc, confirmations, frais, nombre d'entrées et de sorties, taille des anneaux. Ni expéditeur, ni destinataire, ni montant, ni valeur en euros : Monero les masque. Pas de suivi, de graphe ni de surveillance.
  - **Zcash blindé et Pirate Chain : reconnus, non traçables.** Les adresses blindées Zcash (`zs1…`, `u1…`, `zc…`) ouvrent une fiche du même type que Monero ; le format `zs1…` est aussi celui de Pirate Chain (ARRR), ce que la fiche signale. Côté transparent, un paiement qui part vers la partie blindée ou en revient est signalé sous la transaction.
  - **Tag de destination (XRP) et commentaire (TON)** : affichés sous chaque paiement, repris dans le CSV (colonne « Précision ») et dans le rapport PDF. Ils désignent souvent le client d'une plateforme : à reporter dans la réquisition.
- **Transaction** (txid) : date UTC, bloc, frais, tous les mouvements (ou toutes les entrées et sorties pour Bitcoin et Litecoin), avec « ＋ Graphe » sur chacun. Un txid de 64 caractères sans `0x` est cherché successivement sur Bitcoin, Tron, Litecoin, XRP, TON, Dogecoin, Bitcoin Cash et Zcash (XRP en premier s'il est écrit en majuscules), puis sur Monero ; un réseau momentanément injoignable est signalé sans bloquer les autres. Un txid TON en base64 (44 caractères finissant par `=`) est cherché directement sur TON.
- **Valeur en euros** : chaque montant affiche une estimation « ≈ … € » au cours du jour de la transaction (cours journaliers publics de Kraken ; au-delà de deux ans, cours hebdomadaire signalé par un « s »). Seuls les actifs natifs et les USDT/USDC officiels sont valorisés. Le CSV et le rapport PDF reprennent cette estimation.
- **Fiche adresse** : une seule carte. En tête, un bandeau pour l'étiquette principale (rouge : adresse sanctionnée ; vert : plateforme, avec « Réquisition → ») ; puis le réseau, l'adresse, les autres étiquettes en pastilles (un toucher ouvre le détail : source, certitude, « Reprendre dans le dossier », « Retirer du dossier »), les boutons « Explorateur », « Surveiller cette adresse » et « ＋ Étiquette », et enfin solde, activité (première → dernière), nombre de transactions et source.
- **Transactions** : date et heure en **UTC**, montant exact (aucun arrondi), contreparties, txid avec lien vers un explorateur public. Pour Ethereum, choisissez ETH, USDT, USDC ou tous les jetons ERC-20 ; pour Tron, TRX, USDT (TRC-20) ou tous les jetons TRC-20. Disponibles aussi : filtres par période et par montant minimal, et « Charger plus ».
- **Bitcoin** : chaque transaction montre **toutes** ses entrées et sorties (bouton « Détail »). L'heuristique des entrées communes est seulement proposée, avec la mention **Probable** : aucun regroupement d'adresses n'est fait automatiquement. Les transactions qui ressemblent à un CoinJoin sont écartées de ce calcul.
- **Tron** :
  - la liste TRX montre les virements de TRX, y compris les appels de contrat qui transfèrent des TRX ;
  - les autres opérations (délégation de ressources, jetons TRC-10) n'y figurent pas, car elles ne déplacent pas de TRX ;
  - les TRX envoyés par un contrat (transferts internes) ne sont pas encore listés ;
  - TronGrid ne donne pas le nombre total de transactions ;
  - la « première activité » est la date d'activation du compte.
- **Suivre les fonds** : touchez une contrepartie pour ouvrir sa fiche.
- **Fil rouge** : bandeau en haut de la fiche (fixe sous la barre du haut sur téléphone, en tête de la colonne de gauche sur ordinateur) qui montre où l'on en est : « 1 départ › 2 vous êtes ici › 3 Binance plateforme ». Il suit les transactions ajoutées au graphe du dossier (l'argent remonté jusqu'au départ, puis la suite déjà consultée ; arrêt à une plateforme, 12 étapes au plus) ; sans graphe, les fiches ouvertes dans l'onglet. Chaque étape se touche pour y revenir. « Piste » ouvre le détail (autres pistes numérotées « 3b », « 3c », bouton de réquisition sur la plateforme) ; dans la liste des transactions, les adresses de la piste portent « Étape N » ou « ✓ consultée ». La corbeille rouge réinitialise le fil rouge après confirmation (il repart de l'adresse affichée ; graphe et dossier intacts ; « Annuler » pendant quelques secondes).
- **Adresses sosies** : une contrepartie qui commence et finit comme l'adresse consultée sans être identique est signalée « Adresse sosie ? » (empoisonnement d'adresse).

### Graphe des flux

- Sur chaque transaction, le bouton **« ＋ Graphe »** l'ajoute au graphe du dossier ouvert (ou de la consultation libre).
- Menu **Graphe** : chaque case est une adresse, chaque flèche de l'argent qui passe. Les flèches d'une même paire d'adresses sont regroupées (montant total exact par actif, nombre de flux).
- Style de la flèche selon la certitude la plus faible de ses flux : **trait plein** = établi, **tirets** = probable, **pointillés** = hypothèse.
- Un mode d'emploi en quatre gestes est affiché au-dessus du schéma (masquable).
- Toucher une flèche : liste des flux (date UTC, montant, txid), réglage de la certitude, note, mise en évidence (trait épais), retrait.
- Toucher une adresse : fiche d'options — ouvrir la fiche, relier à une autre adresse, surveiller, copier, **suivre les fonds** depuis la dernière arrivée, **mettre en évidence** (5 couleurs), **note** (visible sur la case et dans le PDF), retrait de l'adresse et de ses flèches.
- **Relier deux adresses** : mode « 🔗 Relier », puis toucher l'adresse de départ et celle d'arrivée ; on choisit la certitude et on écrit la justification (obligatoire). Le lien apparaît selon sa certitude.
- Les cases se déplacent au doigt en mode « Déplacer, choisir » (positions mémorisées, séparément pour le téléphone et l'ordinateur) ; « Réorganiser automatiquement » revient à la disposition en colonnes, dans le sens des fonds.
- Bitcoin : pour une transaction reçue payée par plusieurs adresses, chaque flèche porte le total reçu (on ne peut pas savoir qui a payé quoi), ce que précise une mention.
- Chaque ajout, modification ou retrait est inscrit au journal du dossier. Le graphe est inclus dans l'export.
- **Suivi automatique** : depuis une transaction de la fiche d'adresse (« Suivre ⇢ »), depuis une adresse ou une flèche du graphe, ou depuis la carte « Suivi automatique des fonds » sous le schéma, qui liste les **bouts de piste** (adresses ayant reçu des fonds sans suite connue). L'outil cherche les sorties qui suivent l'arrivée des fonds (même actif, ordre chronologique, montant), sur 10 ou 20 sauts au choix (20 au plus ; au plus 3 flux proposés par saut). Il s'arrête à une plateforme, un point de rupture (mélangeur, pont, échange décentralisé), une adresse sanctionnée ou des fonds immobiles, et dresse la liste de ces arrêts. Les étiquettes posées dans le dossier comptent comme les étiquettes publiques. Plateforme atteinte : encadré mis en évidence avec l'**adresse à indiquer dans la réquisition** (la dernière adresse avant la plateforme, en général l'adresse de dépôt d'un client) et un lien vers la réquisition pré-remplie. Tous les flux ajoutés sont en **Hypothèse** ; chaque consultation est journalisée comme une consultation manuelle.
- **Frise chronologique** : onglet du menu Graphe, flux jour par jour (heures UTC, montant, valeur en euros, certitude, notes).
- **Export** : « PDF » produit le schéma seul (couleurs et notes comprises) suivi du détail de chaque flèche ; son empreinte SHA-256 est signée et inscrite au journal. « Image PNG » et « Image SVG » téléchargent le schéma (fond blanc, légende et mention de prudence).

### Points de rupture

- Étiquettes publiques « Pont entre blockchains » et « Échange décentralisé » (listes Etherscan), en plus des mélangeurs.
- Sur une transaction : **CoinJoin probable** (au moins 3 entrées et 3 sorties de même montant) et **échange de jetons** (une adresse cède un actif et en reçoit un autre dans la même transaction) sont signalés comme indices calculés.

### Réquisition

- Menu **Dossiers → Préparer une réquisition** (ou lien depuis une fiche de plateforme) : projet de texte en **français ou anglais**, pré-rempli avec les adresses du dossier (celles étiquetées « plateforme » sont cochées d'office) et les transactions du graphe qui y arrivent (txid, date UTC, montant).
- Deux modèles : identification du client d'une plateforme, ou gel d'USDT/USDC par l'émetteur. Les articles du code de procédure pénale cités (60-1, 77-1-1, 99-3) sont indicatifs : à vérifier avec les modèles de l'unité.
- Copie en un toucher ou téléchargement en `.txt`. Rien de ce qui est saisi n'est envoyé ni enregistré.
- **Annuaire** : canaux « forces de l'ordre » publiés par Binance, OKX, Crypto.com, KuCoin, Bitget et MEXC (pages officielles consultées le 3 décembre 2026). Pour les autres (Tether, Circle, Coinbase, Kraken, Bybit…), aucun canal public n'a pu être vérifié : l'outil le dit, sans inventer d'adresse.

### Visite guidée

Au tout premier lancement, un message de bienvenue présente l'outil (tracer, analyser, rédiger) sous le logo K animé : le K, un tronc qui se divise vers deux adresses, se dessine puis des fonds y circulent en boucle (immobile si le téléphone limite les animations). « Découvrir l'outil » lance la visite guidée, « Commencer directement » la saute. Ensuite, une visite guidée met en lumière, une à une, les zones de l'accueil (recherche, lecteur de photo et QR code, tableau de bord, aide à la procédure, menu), puis celles du graphe à sa première ouverture avec des flux (schéma, liaison de deux adresses, frise, suivi automatique, export). Elle ne s'affiche qu'une fois par appareil (mémoire locale du navigateur) ; « Revoir l'accueil et la visite guidée » dans l'aide les relance. Échap ou « Passer » la ferme.

### Lecture d'un QR code

Icône QR code dans le champ de recherche : la caméra arrière s'ouvre et lit le QR code (adresse seule, `bitcoin:…?amount=…`, `tron:…`, `ethereum:…`, y compris le destinataire d'un transfert de jeton `ethereum:0xCONTRAT/transfer?address=…`), puis ouvre la fiche. En bas de l'écran, comme dans l'appareil photo du téléphone : le déclencheur (icône appareil photo) prend l'adresse écrite en photo, l'icône image à sa gauche importe une photo ou une capture d'écran de la galerie (seule icône proposée sans caméra : refusée, ordinateur). Tout se passe dans le téléphone : aucune image n'est envoyée. L'en-tête `Permissions-Policy` autorise la caméra pour le site lui-même seulement (`camera=(self)`).

### Adresse écrite sur une capture d'écran

Si l'image ne contient pas de QR code, le texte est lu dans le téléphone, sans rien envoyer : modèles **PP-OCRv5** de PaddleOCR (détection des lignes et lecture, licence Apache-2.0) exécutés par **ONNX Runtime Web** (licence MIT, WebAssembly). Les adresses trouvées s'affichent en liste ; on touche celle à consulter.

- **Photo prise depuis la caméra** : en pleine définition du capteur quand le navigateur le permet (Chrome sur Android), sinon la meilleure image du flux vidéo (jusqu'à 3840 × 2160).
- **Lecture en deux temps**, comme PaddleOCR : un premier modèle repère chaque ligne de texte, même penchée (papier photographié de biais, écran photographié de travers) ; la ligne est redressée, puis un second modèle la lit. Si aucune adresse n'est trouvée, deuxième lecture avec les lignes étirées (lettres identiques côte à côte, « rrr ») puis, sur une grande photo, repérage en plus haute définition (petit texte).
- La photo reste affichée : on peut **encadrer l'adresse au doigt** puis « Lire la zone ».
- Le **texte lu** est affiché et modifiable : on sélectionne l'adresse (ou on corrige un caractère), puis « Rechercher ».
- La lecture confond parfois des caractères voisins (`0`/`O`, `1`/`l`, `B`/`8`, `rn`/`m`…), coupe les adresses en fin de ligne ou fusionne deux lettres identiques. Le site essaie des corrections, mais **ne propose qu'une adresse dont la somme de contrôle est juste** (base58, bech32, casse EIP-55) : une adresse corrigée est signalée comme telle.
  - Adresse `0x` en casse mélangée : sa somme de contrôle ne porte que sur la casse des lettres, donc le nombre de corrections essayées est limité pour garder le risque d'une adresse fausse sous 1 sur 1 000 ; une adresse `0x` à contrôle faux n'est jamais « devinée » en minuscules.
  - Une adresse `0x` écrite tout en minuscules n'a pas de contrôle : elle est signalée « à comparer caractère par caractère avec l'image ».
  - Une adresse Solana n'a pas de somme de contrôle : elle n'est retenue que lue telle quelle, jamais corrigée ni recollée à des mots voisins.
- **Banc d'essai** (110 images générées : captures d'écran claires et sombres, SMS, photos d'écran inclinées avec reflet et trame, images de caméra en 720p et 1080p, procès-verbaux photographiés de près, de loin et de biais) : 107 adresses lues sur 110, **aucune adresse fausse** ; l'ancien lecteur (tesseract.js) en lisait 26 sur les 60 images ordinaires, avec 12 adresses fausses. Environ 0,6 s par photo sur un ordinateur à 4 cœurs (1,4 s sur un seul cœur) ; plus lent sur un téléphone, non mesuré sur un appareil réel.
- **Téléchargement** à la première lecture : environ 26 Mo (moteur WebAssembly compressé 3,8 Mo, modèle de détection 4,9 Mo, modèle de lecture 16,6 Mo), avec une barre de progression ; ensuite gardé sur l'appareil par le service worker (cache séparé, non effacé à la déconnexion : il ne contient aucune donnée d'enquête), lecture possible hors ligne.
- **Plusieurs cœurs** : la lecture utilise jusqu'à 4 cœurs du téléphone si la page est isolée. Le site envoie pour cela `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: require-corp` (aucune ressource extérieure ne peut être chargée ni piloter la page, ce qui renforce aussi la CSP). Sans isolation (ancien navigateur, version locale ouverte depuis un fichier), un seul cœur, environ deux fois plus lent.
- Les fichiers de reconnaissance sont copiés depuis `node_modules` dans `public/ocr` avant `dev` et `build` (`scripts/copy-ocr.mjs`, dossier non versionné ; le moteur WebAssembly y est compressé en gzip). Le module `ort.wasm.min.mjs` est chargé tel quel depuis `/ocr` (import non empaqueté, servi en `text/javascript`). La reconnaissance tourne en WebAssembly : la CSP ajoute `'wasm-unsafe-eval'` (exécution de WebAssembly seulement, pas d'`eval` JavaScript) ; aucun domaine externe n'est autorisé.

### Aide à la procédure

Page `/procedure` (menu « Procédure » sur ordinateur ; carte sur l'accueil et lien dans l'aide sur téléphone). Quatre trames de PV « cryptoactifs » en commission rogatoire, reprises des modèles d'unité :

- PV de réquisition à une plateforme (mission à cocher, personne requise et modalité d'envoi pour Binance et Coinbase) ;
- PV d'investigations (exploitation d'un retour de réquisition : objet, identification du compte, flux entrants et sortants tirés du graphe, conclusion) ;
- PV d'investigations / motivation d'ordonnance de saisie (art. 706-153 CPP) ;
- PV de transfert d'actifs numériques vers l'AGRASC (un tableau par saisie, frais).

Chaque trame s'exporte **pré-remplie** (enquêteur, cadre de la commission rogatoire, adresses et flux du dossier ouvert) ou **vierge** (trame seule, pointillés, aucune valeur ni exemple), au format OpenDocument `.odt` (LibreOffice, Word) ou PDF. Le cartouche reproduit celui des trames d'unité (bloc « GENDARMERIE NATIONALE » grisé, intitulés en italique, cases Code unité / N° P.V. / Année / N° dossier justice / N° pièce / N° feuillet), et les pages suivantes portent le bandeau « PV n° / Pièce n° / Feuillet n° ». Les fichiers sont produits dans le navigateur : rien n'est envoyé au serveur. L'identité de l'enquêteur et le cadre de chaque dossier sont mémorisés dans l'appareil seulement. Ce sont des projets à reprendre dans le logiciel de rédaction des procédures.

### Surveillance d'adresses

- Sur une fiche, « Surveiller cette adresse » l'inscrit dans le dossier ouvert. Onglet **Surveillance** : compteurs, ajout direct d'une adresse au dossier ouvert, puis un **tableau de bord** de toutes les adresses surveillées, tous dossiers confondus (mouvements en tête) : adresse, réseau, étiquette, dossier, état, dernier contrôle, et deux actions directes, « Consulter » (ouvre la fiche dans le dossier de l'adresse) et « Supprimer » (arrête la surveillance, annulable quelques secondes). Un tableau sur ordinateur et tablette, une carte par adresse sur téléphone. Une pastille sur l'onglet signale les mouvements à lire.
- À chaque ouverture de session (une fois par onglet ou par lancement de l'application), les adresses surveillées du dossier ouvert (20 au maximum) sont recontrôlées. Si le solde ou le nombre de transactions a changé, un bandeau l'indique en haut de l'écran, et le changement est inscrit au journal.
- Aucun contrôle n'a lieu quand l'application est fermée (pas de serveur de surveillance ni de notification : contrainte de gratuité).

### Interface

- Direction « registre » : papier et encre, police du système (titres serrés et gras, libellés en chasse fixe), illustration animée en fond de l'accueil (« réseau vivant » : un réseau d'adresses volontairement aéré, que traverse un parcours tiré au hasard (de gauche à droite ou de haut en bas, jamais deux fois le même de suite), allumé saut après saut aux couleurs de certitude ; sur téléphone, il reste en haut, au-dessus de la liste des blockchains ; il s'efface en fondu quand on fait défiler la page ; aucun fond animé sur les autres pages ; image fixe si l'appareil limite les animations), filets fins, couleur réservée aux certitudes et aux alertes ; mode sombre selon le réglage du téléphone. Textes courts, pictogrammes. Données en police à chasse fixe.
- **Accueil = tableau de bord** : champ de recherche, puis quatre cartes (dernières adresses consultées, surveillance, dossier et graphe avec pistes à suivre, progression du cours) et le parcours d'une enquête en quatre étapes (voir « Comment ça marche » ci-dessous).
- Sur téléphone : un bouton rond flottant en bas, à l'icône de la rubrique en cours, déploie toutes les rubriques en éventail animé (Accueil, Dossiers, Graphe, Surveillance, Procédure, Cours, Aide) ; animation coupée si le téléphone limite les animations. Le menu Dossiers est organisé en onglets (Dossier ouvert, Mes dossiers, Nouveau dossier, Importer un dossier, Exporter un dossier), en colonne à gauche sur ordinateur et tablette. Une icône réglages, en haut à droite sur tous les écrans, ouvre la page **Paramètres** : espace occupé dans l'appareil, effacement des dernières recherches et de l'identité mémorisée pour les PV. Une fois ajouté à l'écran d'accueil, le site s'ouvre comme une application, avec son icône Kryptoflux.
- **Sur ordinateur** (écran d'au moins 1 280 px avec souris ou pavé tactile ; téléphones et tablettes gardent leur mise en page) : le site occupe toute la largeur, jusqu'à 1 600 px. Barre du haut pleine largeur (logo à gauche, rubriques, champ de recherche à droite, raccourci Ctrl K). Contenu en colonnes : accueil (titre et recherche centrés, puis les quatre cartes du tableau de bord sur une ligne, centrées, et le parcours en quatre étapes dessous), fiche d'adresse et fiche de transaction (résumé fixe à gauche, transactions à droite), réquisition et procédure (formulaire à gauche, texte ou export à droite), cours (reprise à gauche, parties à droite ; chapitre en colonne de lecture de 54 rem), aide en grilles. Les paragraphes restent à une longueur de ligne lisible.
- Même style sur tous les écrans : chaque carte (tableau de bord, fiche adresse, transaction, dossiers, préjudice) porte un pictogramme dans un carré teinté de la couleur de sa rubrique.
- **Hiérarchie des boutons** : une seule couleur d'accent (bleu) pour tout ce qui se touche. Bouton principal plein et plus haut (un par écran), bouton secondaire à contour épais, action discrète en lien souligné. Les cartes cliquables ont une ombre, un chevron › et s'enfoncent légèrement au toucher ; les blocs d'information restent à plat. Onglet actif plein : le fond bleu glisse d'un onglet à l'autre avec un léger rebond (Dossiers, Schéma/Frise du graphe, actifs d'une adresse ; flèches du clavier ; animation coupée si le téléphone limite les animations), champs de saisie au contour marqué avec halo au focus, transitions de 150 ms.
- **Retours immédiats** : messages en bas d'écran après chaque action (copie, ajout au graphe…), avec un bouton d'action quand c'est utile. Un appui sur une adresse ou un txid affiché en entier le copie (« Copié »).
- **Chargement visible** : squelettes gris à la place des fiches, puis « Lecture des transactions : 6 sur 15 » et les lignes qui apparaissent au fur et à mesure (réponse du serveur envoyée par morceaux).
- **Heures** : chaque heure est donnée en UTC (référence des blockchains et des exports) avec l'heure de Paris à côté, été comme hiver.
- **Liste des transactions** : sélecteur **Tous / Entrants / Sortants** en tête (filtre immédiat des transactions chargées). Chaque transaction tient sur trois lignes (montant et date ; contrepartie et heure de Paris ; txid et actions), quatre sur téléphone ; liseré vert (entrant) ou brun (sortant) et flèche ; euros en gris. Contrepartie **plateforme d'échange**, mélangeur, pont, échange décentralisé ou adresse sanctionnée : bandeau coloré dans la transaction, et pour une plateforme le bouton « Préparer la réquisition » (destinataire pré-rempli) ; les plateformes repérées sont résumées en tête de liste. Une adresse qui n'a bougé que des jetons s'ouvre sur « Tous les jetons ». « Retrouver un paiement » : montant et jour déclarés par la victime, écart toléré au choix ; la liste se limite à la veille, au jour et au lendemain et surligne les paiements proches. Après « + Graphe », le message propose « Suivre la suite » (suivi automatique lancé aussitôt).
- **Graphe** : retirer une adresse ou un flux se fait sans fenêtre de confirmation ; le message « Annuler » le remet pendant 10 secondes (retrait et annulation restent au journal). Sur téléphone, la fiche d'une adresse ou d'un flux **monte du bas de l'écran** avec un léger rebond et suit le doigt : un geste vif ou assez long vers le bas la referme, vers le haut elle résiste (effet élastique) ; un toucher sur le fond assombri ou Échap la ferme aussi. Fenêtres du lexique : glisser vers le bas pour fermer.
- **Frise chronologique** animée : le fil de chaque journée se dessine et les flux apparaissent un à un au fil du défilement.
- **Préjudice suivi** : les montants défilent jusqu'à leur valeur quand la carte arrive à l'écran, et la barre de répartition se remplit de gauche à droite (les lecteurs d'écran lisent directement la valeur finale).
- **Dossier ouvert** : une pastille dans l'en-tête, sur toutes les pages, indique le dossier où s'enregistrent les consultations (son numéro, ou « Sans dossier ») et mène aux dossiers.
- **Thème sombre unique** (graphite, pas de noir pur) et **relief** : trois niveaux de gris (fond, carte, élément en avant), cartes éclairées par le haut (liseré clair et léger dégradé), trois niveaux d'ombre définis une seule fois dans `globals.css` (bloc posé, carte cliquable qui se soulève au survol, élément flottant), bouton principal avec reflet, en-tête ombré.
- **Blockchains prises en charge** (accueil) : deux lignes de pastilles qui défilent en boucle, la première vers la gauche, la seconde vers la droite (bandeau réécrit pour Kryptoflux sur le modèle du composant « logo-cloud-3 » de 21st.dev, sans la bibliothèque d'icônes d'origine : les icônes sont celles des réseaux déjà embarquées). On peut aussi les faire défiler à la main, en glissant du doigt ou à la souris ; le défilement automatique reprend un instant après. Pause au survol de la souris ; un glissement vertical fait toujours défiler la page. Immobiles sur plusieurs lignes si l'appareil limite les animations.
- **Comment ça marche** (accueil) : les quatre étapes en cartes (2 × 2), chacune avec son icône et une courte scène animée (adresse reconnue, graphe qui se dessine, alerte, réquisition tamponnée). La scène reste figée sur sa dernière image et se joue au survol de la souris, au toucher sur téléphone ou au focus clavier ; immobile si l'appareil limite les animations.
- **Cohérence visuelle** : une seule règle de sélection (carte choisie : contour et fond bleus, `choiceClass` ; bascule entre vues : onglets à pastille bleue, `AnimatedTabs`, avec un fondu quand d'autres onglets sont cachés), un seul style de champ (`fieldClass`), un seul modèle de carte-lien (`LinkCard`). Sur téléphone, chaque action d'une fiche n'apparaît qu'une fois (« Explorateur » dans la barre du bas, « Copier » à côté de l'identifiant).
- **Icônes des réseaux et des jetons** : petite icône (16 à 20 px), toujours à côté du nom écrit, partout où un réseau ou une monnaie est cité (réseaux pris en charge sous la recherche, badges des fiches, soldes et montants, listes des dossiers, surveillance, graphe, frise, réquisition et procédure côté écran, texte du cours à la première mention, y compris Monero, Bitcoin Cash et XRP, cités dans le cours sans être pris en charge par l'outil ; « Base » n'est reconnu que dans une énumération de réseaux, car c'est aussi un mot courant). Le logo d'un jeton n'apparaît que si son contrat est le contrat officiel connu (USDT, USDC) ; un jeton qui reprend ce nom sur un autre contrat a une pastille neutre avec son initiale, intitulée « jeton non vérifié ». Jamais dans les PV, réquisitions ni PDF, ni dans les schémas du cours. Composant unique : `src/components/ui/crypto-icon.tsx`.
- **Palette de recherche** (loupe de l'en-tête, Ctrl K ou ⌘ K, ou « / ») : une adresse ou un txid collé ouvre sa fiche ; sinon recherche, sans tenir compte des accents, dans les rubriques, les dossiers de l'appareil, les chapitres du cours et le lexique. Flèches et Entrée au clavier. Tout se passe dans le navigateur ; son contenu n'est chargé qu'à la première ouverture.
- Toutes ces animations sont écrites pour Kryptoflux, sur le modèle de composants de 21st.dev, sans bibliothèque ajoutée, et sont coupées si le téléphone limite les animations.
- **Accueil** : en touchant le champ de recherche vide, un menu déroulant propose les dernières recherches (huit fiches au plus, gardées dans ce navigateur uniquement, avec un bouton « Effacer »). Sur une fiche, barre d'actions en bas (Copier, Explorateur, Liste, Graphe) de part et d'autre du bouton de navigation ; bouton et barre se cachent quand on fait défiler vers le bas et reviennent dès qu'on remonte. États vides illustrés avec une action claire.
- **Hors ligne** : un service worker (servi par le site lui-même, aucun tiers) garde une copie des pages visitées. Sans réseau, un bandeau l'indique ; les pages déjà ouvertes, les fiches déjà consultées (cache du téléphone) et les dossiers restent lisibles. Les appels à l'API ne sont jamais mis en cache par le service worker. Les copies sont effacées à l'affichage de la page de connexion (« Quitter »).
- Le journal d'audit et le contrôle d'intégrité sont regroupés dans la section repliée **Traçabilité** de chaque dossier ; le journal complet figure aussi dans le rapport PDF.

### Aide pour débutants

- Menu **Cours** : cours complet pour partir de zéro, en 24 chapitres courts avec quiz, rangés en six parties présentées en **volets dépliables** (la partie du prochain chapitre à faire est ouverte, chaque volet montre sa progression et sa durée) : les bases (cryptomonnaie, blockchain, chiffrement et signatures, principales blockchains, jetons et stablecoins) ; Bitcoin, Ethereum et DeFi (minage, halving, forks, contrats, gas, preuve d'enjeu, pools, ponts, NFT) ; portefeuilles et transactions (phrase de récupération, clés étendues xpub/xprv, chemins de dérivation, logiciels, lecture d'une transaction) ; enquêter (méthode de traçage, plateformes et réquisitions, mélangeurs et ponts, escroqueries, réception de la plainte, des faits aux réquisitions, perquisition) ; droit et saisie (cadre juridique, PSAN et MiCA, blanchiment, saisie et confiscation avec l'Agrasc) ; outils et réflexes. Les chapitres sont illustrés (schémas dessinés, cartes mémoire, cas pratiques, chiffres clés, listes à cocher pour le terrain) et citent leurs sources publiques et officielles. Chaque article de loi, règlement européen, loi ou autorité cité dans le texte est un **lien vers la source officielle** (Légifrance, EUR-Lex, AMF, ACPR, Tracfin, GAFI, Agrasc, livres blancs de Bitcoin et d'Ethereum), ouvert dans un nouvel onglet. Les liens sont réunis dans un registre unique (`src/lib/help/sources.ts`) ; les liens Légifrance ouvrent la version en vigueur, et les articles du code de procédure pénale signalent leur remplacement au 1er janvier 2029 (ordonnance n° 2025-1091). Les tests vérifient que chaque source citée existe et que les liens pointent vers des sites officiels. Trois **vidéos en schémas animés** (une transaction bitcoin pas à pas, le trajet de l'argent d'une escroquerie, la saisie par transfert vers l'Agrasc) se lisent plan par plan, avec un commentaire à chaque plan, pause et retour en arrière ; elles sont dessinées dans la page (aucun fichier vidéo ni service externe) et restent immobiles si le téléphone limite les animations. En fin de cours, une **évaluation finale** reprend une question par chapitre (objectif : 80 %), corrige les erreurs avec un lien vers le chapitre à revoir, et change de questions à chaque tentative ; rien n'est enregistré. La progression est gardée dans le navigateur.
- **Lecture du cours** (sans bibliothèque, animations coupées si le téléphone les limite) :
  - sommaire : anneau de progression et carte « Reprendre le cours », parties reliées par un chemin dont les jalons se remplissent, volets qui s'ouvrent en douceur, coches dessinées ;
  - chapitre : barre de lecture en haut, pastille « Sections » (téléphone) ou sommaire latéral (ordinateur) qui suit la section lue, blocs qui apparaissent au défilement, carte « Chapitre suivant » à toucher ou faire glisser ;
  - contenus : cartes mémoire en paquet (retournement 3D, glisser pour passer), cas pratiques en trois étapes (situation, brouillon facultatif, réponse), chiffres clés qui défilent jusqu'à leur valeur exacte, encadrés à icône, tableaux en fiches sur téléphone, schémas à agrandir (zoom et pincement), listes à cocher gardées dans l'appareil ;
  - quiz en cartes (une question à la fois, réaction juste/faux, score en anneau), évaluation finale avec chapitres à revoir, et page **Réviser mes erreurs** qui reprend les questions ratées (gardées dans l'appareil, une bonne réponse les retire).
- **Export PDF du cours** : un bouton « PDF » sur chaque chapitre, et « Tout le cours en PDF » sur le sommaire (sommaire cliquable, signets). Le fichier est fabriqué dans le navigateur, par le même générateur PDF que le rapport de dossier (polices standard, aucune dépendance, aucun appel réseau). Les **schémas y figurent en image** (dessinés dans le navigateur, en thème clair) ; si l'un d'eux ne peut pas être dessiné, sa légende est écrite à sa place. Les autres éléments interactifs y sont repris en texte, sans perte : commentaire de chaque plan des vidéos, recto et verso des cartes, situation, question et réponse des cas pratiques, chiffres clés, listes à cocher, questions du quiz avec la bonne réponse et l'explication. Chaque terme du lexique est un **lien cliquable vers sa définition**, en annexe (définition, explication, exemple, renvois, sources) ; les sources officielles sont des liens vers Légifrance, EUR-Lex, etc. Quand le site est servi en https, un lien renvoie aussi au chapitre en ligne pour voir les animations des vidéos.
- Menu **Aide**, en onglets présentés comme ceux des Dossiers (colonne à gauche sur ordinateur et tablette, une ligne d'icônes sur téléphone ; un onglet à l'écran ; le fragment `#lexique` ou `#txid` ouvre l'onglet et la définition voulus) : tutoriel en 8 étapes, adresses publiques pour s'exercer, bonnes pratiques, questions fréquentes et lexique complet, avec un champ de filtre (139 termes) : notions crypto, sigles des autorités et des services (AMF, ACPR, GAFI, PSCA, DACG, C3N, PIAC, ONAF…), termes de procédure (OPJ, JLD, flagrance, commission rogatoire, ordonnance de maintien, certificat de gel, entraide), normes techniques (BIP39, SegWit, Taproot, EIP-1559…). Les définitions juridiques renvoient à leurs sources officielles. Dans le cours, ces termes s'expliquent d'un toucher.
- Dans tout l'outil, les mots techniques soulignés en pointillés (ou le bouton **?**) ouvrent une explication d'un toucher.
- Au premier lancement, un message de bienvenue (logo animé) présente l'outil, puis propose la visite guidée de l'accueil.
- Les explications des quiz et de l'évaluation finale contiennent, comme le reste du cours, les termes du lexique et les liens vers les articles cités.

### Étiquettes et sanctions

- **Alerte sanctions** :
  - une adresse inscrite sur la liste **OFAC SDN** affiche un bandeau rouge en tête de sa carte, avec l'entité et le programme ; la source (référence SDN, date de la liste) s'ouvre d'un toucher ;
  - dans la liste des transactions, toute contrepartie sanctionnée porte un badge **SANCTION** ;
  - un bandeau compte les transactions concernées.
- **Étiquettes publiques** : chaque étiquette indique sa source (avec un lien), sa licence, sa date d'import et son niveau de certitude.
  - **OFAC** : niveau **Établi**, source officielle.
  - Listes communautaires (étiquettes des explorateurs, signalements de fraude, rançongiciels) : niveau **Probable**, avec la mention « provenance non vérifiée, à confirmer par réquisition ». Ce sont des indices pour orienter l'enquête, jamais une preuve.
  - Les fraudes, piratages et rançongiciels ressortent en orange parmi les étiquettes de la fiche.
  - Une étiquette relevée sur un autre réseau compatible Ethereum (même adresse 0x) est affichée avec la mention « (relevée sur Ethereum, Base…) ».
  - Les mentions « sanction » des explorateurs ne donnent jamais le bandeau rouge : seule la liste officielle de l'OFAC le donne (Tornado Cash, par exemple, a été retiré de la liste OFAC en mars 2025).
- **Étiquettes du dossier** (bouton « ＋ Étiquette » de la fiche) : vous posez votre propre étiquette, avec :
  - une catégorie, dont « Mis en cause » et « Victime » ;
  - un niveau : **Établi** (confirmé par réquisition, PV…), **Probable** ou **Hypothèse** ;
  - un fondement.

  Le bouton « Reprendre dans le dossier » part d'une étiquette publique : c'est ainsi que vous la **validez**. Chaque ajout ou retrait est inscrit au journal du dossier, et les étiquettes du dossier apparaissent en badge sur les contreparties.
- **Mise à jour** : chaque lundi, par GitHub Actions.
  - La liste OFAC est embarquée dans le site (« Mise à jour des étiquettes ») : les tests sont vérifiés avant d'enregistrer, puis Vercel republie le site.
  - Les listes communautaires (environ 157 000 étiquettes) sont publiées avec les listes officielles des plateformes, sur la branche `donnees-plateformes` (voir plus bas) : le site ne télécharge que la petite tranche utile (environ 3 ko), sans ralentir.
  - Lancement manuel : bouton « Run workflow ».
- **Sources des étiquettes** (licences vérifiées le 10 décembre 2026) :

  | Source | Contenu | Licence | Niveau |
  |---|---|---|---|
  | OFAC, liste SDN (Trésor américain) | 1 030 adresses Bitcoin, Litecoin, Ethereum et Tron (dont USDT) | domaine public | Établi |
  | dawsbot/eth-labels (branche v1, liste mise à jour en juillet 2026) | environ 113 000 étiquettes d'explorateurs sur 9 réseaux (Ethereum, Base, Arbitrum, Optimism, BNB Chain, Avalanche, World Chain, Celo, Gnosis) : notamment 19 000 adresses de dépôt Bitget, 6 000 Deribit, 5 400 Binance, 1 100 Bithumb, 1 000 Coinbase (dont Coinbase Prime), 590 Kraken, 570 OKX, 530 HTX, et des centaines d'autres plateformes ; ponts, échanges décentralisés, robots, hameçonnage | MIT | Probable |
  | brianleect/etherscan-labels (2023) | environ 45 000 étiquettes d'Etherscan, BscScan, Polygonscan, Arbiscan, Optimism, Snowtrace et FtmScan | MIT | Probable |
  | Forta, labelled-datasets (2023) | environ 16 000 adresses d'hameçonnage, contrats malveillants et leurs créateurs | MIT | Probable |
  | MyEtherWallet, ethereum-lists | 715 adresses frauduleuses signalées (« darklist », dernière mise à jour en novembre 2020) | MIT | Probable |
  | Ransomwhere (Jack Cable, Zenodo, doi:10.5281/zenodo.13999026, octobre 2024) | 11 178 adresses Bitcoin ayant reçu des rançons, avec la famille du rançongiciel (Locky, Conti, Ryuk, Netwalker…) | CC BY 4.0 | Probable |
  | Blockscout, étiquettes livrées avec les transferts (dont celles de l'Open Labels Initiative) | contreparties des réseaux lus par Blockscout (Ethereum, Base, Arbitrum, Optimism…) classées plateforme, échange décentralisé, pont ou mélangeur d'après leur étiquette générique (« Exchange », « Bridge »…) ; lues en direct, sans requête supplémentaire | aucune licence publiée pour ces données (code de l'Open Labels Initiative sous MIT) | Probable, provenance non vérifiée |

- **Listes officielles des plateformes** : Binance, OKX et KuCoin publient elles-mêmes leurs adresses (« preuve de réserves »). Kryptoflux les consulte pour chaque adresse affichée (fiche, contreparties, graphe, suivi) :
  - **Binance** : environ 12 millions d'**adresses de dépôt de clients** (Ethereum, Tron, BNB Chain, Avalanche, Base, Optimism, Arbitrum…) et environ 5 000 portefeuilles de la plateforme ;
  - **OKX** : environ 570 000 adresses lisibles par Kryptoflux (dont 474 000 sur Tron), chacune signée « I am an OKX address », sans distinction dépôt / portefeuille ;
  - **KuCoin** : environ 200 portefeuilles vérifiés par l'auditeur Hacken (rapport PDF mensuel) ; KuCoin ne publie pas ses adresses de dépôt.
  - Niveau **Établi** (publication de la plateforme elle-même). Le bandeau vert en tête de fiche donne la plateforme, la nature de l'adresse, la date de la liste et un bouton « Réquisition → ».
  - **Mise à jour** : chaque lundi, GitHub Actions (« Mise à jour des listes des plateformes et des étiquettes communautaires ») ouvre les pages officielles dans un navigateur, clique sur le bouton de téléchargement, construit l'index, y ajoute les listes communautaires et publie le tout sur la branche `donnees-plateformes`. Rien à redéployer : le site et la version locale lisent toujours la dernière version. En cas d'échec d'une partie (page modifiée, source indisponible), la version précédente de cette partie reste en place et GitHub prévient par courriel.
  - **Confidentialité** : l'index ne contient que des empreintes (SHA-256 tronquées), réparties en 4 096 tranches. Pour une adresse, le serveur ne télécharge que sa tranche (environ 20 ko) : l'adresse consultée n'est jamais envoyée.
  - **Sans liste officielle** (vérifié le 10 décembre 2026) : Coinbase, Kraken, Bybit, Bitget, Gate, HTX, MEXC, BingX, CoinEx, BitMart, Crypto.com, Deribit, Bitfinex, Bitvavo. Leurs adresses connues viennent des listes communautaires ci-dessus (niveau Probable) : par exemple environ 1 000 adresses Coinbase et 19 000 adresses de dépôt Bitget.
  - **Non reprises** :
    - les bases de Dune (licence BSL) et de DefiLlama (aucune licence), qu'il faudrait republier dans ce dépôt public ;
    - les étiquettes de Tronscan, dont les conditions d'utilisation (4 janvier 2022) interdisent l'extraction automatique, la reproduction de ses données et les applications tierces sans accord écrit ;
    - scamsniffer/scam-database (licence GPL-3, refusée) et CryptoScamDB (aucune licence) ;
    - les données de l'Open Labels Initiative (aucune licence de réutilisation publiée pour les données) : seules les étiquettes que Blockscout livre avec les transferts sont lues, en direct.
- **Adresse de dépôt probable** : quand la plupart des sorties d'une adresse partent vers une même plateforme (étiquetée par l'une des sources ci-dessus), la liste des transactions affiche « Adresse de dépôt probable chez … » : c'est ainsi que les plateformes regroupent les fonds de leurs clients. Cette déduction couvre aussi les plateformes sans liste officielle dès que leur portefeuille est étiqueté.

### Dossiers : enregistrer, reprendre, transmettre

Menu **Dossiers** :
- **Consultation à la volée** : sans dossier ouvert, les recherches sont notées dans une « Consultation libre ». Vous pouvez l'enregistrer comme dossier à tout moment.
- **Créer un dossier** : saisissez un numéro de procédure libre et un titre. Le dossier ouvert reçoit toutes les consultations suivantes : adresses consultées, notes et journal.
- **Journal** :
  - Chaque consultation est **signée par le serveur** : date et heure UTC, adresse, source, URL interrogée et empreinte SHA-256 de la réponse.
  - La réponse brute de la source est conservée dans le dossier.
  - « Vérifier l'intégrité » contrôle les signatures et les empreintes. Toute modification ultérieure est détectée.
- **Exporter** : produit un fichier `.json` qui contient le dossier complet et les réponses brutes.
  - Son empreinte SHA-256 s'affiche à l'écran et est inscrite, signée, au journal.
  - Sur téléphone, le bouton propose de l'envoyer ou de l'enregistrer (Fichiers, messagerie…).
- **Rapport PDF** (à joindre à la procédure) :
  - schéma des flux (repères L1, L2…), tableau des flux avec montants exacts, certitude et notes ;
  - adresses du dossier et du graphe, avec leurs étiquettes (dossier et sources publiques : source, licence, date, certitude) ;
  - transactions parcourues (date UTC, sens, montant, contreparties, txid cliquable vers l'explorateur, bloc) ;
  - journal complet des consultations (date et heure UTC, source, adresse, empreinte de la réponse) ;
  - mention en pied de chaque page : « Document d'aide à l'analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être confirmées par réquisition. »
- **Tableau CSV** : toutes les transactions affichées pendant l'enquête (« transactions parcourues »), prêt pour un tableur réglé en français (séparateur `;`, virgule décimale, UTF-8). Montant exact et montant brut en unités de base, contreparties, txid, bloc, lien explorateur, présence dans le graphe et certitude.
- Pour les trois exports (dossier, PDF, CSV), l'empreinte SHA-256 du fichier s'affiche à l'écran et est **horodatée et signée par le serveur**, puis inscrite au journal. Notez-la en procédure : recalculer l'empreinte du fichier (par exemple `sha256sum fichier.pdf`) prouve qu'il n'a pas été modifié. Le PDF est produit dans l'appareil ; à données identiques, il est identique octet pour octet.
- **Préjudice suivi** (carte du dossier, reprise dans le rapport PDF) : indiquez l'adresse de la victime (bouton « C'est la victime » ou étiquette « victime » sur sa fiche). Kryptoflux calcule, en euros au cours du jour de chaque transaction, ce qui est sorti de ses adresses et où cela se trouve dans le graphe :
  - **fonds retrouvés par plateforme** (à réquisitionner), avec un lien vers la réquisition ;
  - **points de rupture** (mélangeur, pont) ;
  - **sans suite connue** (adresses à suivre) et **revenu à la victime** (« gains » versés pour la mettre en confiance).
  - Méthode indicative et affichée comme telle : seuls les flux du graphe comptent ; quand une adresse mélange les fonds de la victime à d'autres, chaque sortie emporte une part proportionnelle ; le suivi s'arrête aux plateformes, mélangeurs et ponts ; les flux « hypothèse » et les jetons sans cours ne sont pas comptés (ils sont dénombrés). Calcul fait dans l'appareil.
- **Importer** : rouvre un fichier exporté, sur le même appareil ou sur un autre (par exemple un ordinateur). L'intégrité est contrôlée à l'import. Un dossier déjà présent n'est jamais écrasé : une copie est créée.

**Important.** Les dossiers restent **dans l'appareil et le navigateur utilisés** ; ils ne sont envoyés nulle part. Le navigateur peut les effacer si vous videz ses données, utilisez la navigation privée ou n'utilisez pas le site pendant longtemps (sur iPhone : environ 7 jours sans visite si le site n'est pas sur l'écran d'accueil). **Exportez régulièrement** : le fichier exporté est la sauvegarde qui fait foi.

## 4. Sources de données et limites gratuites

Vérifiées le 3 décembre 2026.

| Source | Usage | Clé | Limites | Remarques |
|---|---|---|---|---|
| mempool.space | Bitcoin | aucune | non chiffrées ; erreur 429 en cas d'excès, bannissement possible si l'abus se répète | |
| Blockscout (eth.blockscout.com) | Ethereum, ERC-20 | facultative, gratuite sans carte (dev.blockscout.com) | avec clé : 100 000 crédits par jour, 5 requêtes par seconde | |
| TronGrid | Tron | gratuite (facultative ; fonctionne sans, avec des limites plus basses) | quotas non publiés ; erreur 429 ou 403 en cas d'excès, gérée par une attente automatique | |
| litecoinspace.org | Litecoin | aucune | non chiffrées (API compatible mempool) | |
| Blockscout PRO (api.blockscout.com) | Base, Arbitrum, Polygon | **obligatoire**, gratuite (`proapi_…`) | selon l'offre gratuite Blockscout | La documentation Blockscout est contradictoire sur Base (peut-être réservé aux offres payantes) : un message clair s'affiche en cas de refus |
| Ankr, API avancée (rpc.ankr.com) | BNB Chain : historique des transactions et des transferts de jetons | **facultative**, gratuite (offre « Freemium », sans carte) ; sans elle, pas d'historique BNB Chain (soldes, nombre de transactions envoyées et recherche par txid restent disponibles) | 200 millions de crédits par mois, 700 crédits par appel (environ 285 000 appels) | Le jeton figure dans le chemin de l'URL : il est masqué au journal d'audit. Non testé en conditions réelles depuis l'environnement de développement |
| Blockscout d'Optimism (explorer.optimism.io) | Optimism : soldes, historique, détail des transactions | aucune | non chiffrées | Explorateur public d'Optimism (instance Blockscout). Autre instance : `OP_API_BASE` |
| Routescan (api.routescan.io) | Avalanche (C-Chain) : soldes, historique, détail des transactions | aucune | offre gratuite : 2 requêtes par seconde, 10 000 par jour | API compatible Etherscan ; liens vers snowtrace.io |
| Nœud public BNB Chain (bsc-dataseed.bnbchain.org) | BNB Chain : soldes, nature de l'adresse, détail d'une transaction | aucune | non chiffrées | Nœud officiel de BNB Chain |
| Nœud public Solana (api.mainnet-beta.solana.com) | Solana : soldes, historique, détail des transactions | aucune | limites par adresse IP (erreur 429 en cas d'excès, gérée par une attente automatique) ; une transaction = une requête, donc 15 à 30 secondes par page d'historique | Nœud officiel de la Solana Foundation, présenté comme non destiné à un usage intensif. Pour un nœud personnel : `SOLANA_RPC_BASE` |
| Blockchair (api.blockchair.com) | Dogecoin, Bitcoin Cash, Zcash (partie transparente) : soldes, historique, détail des transactions | aucune (une clé payante existe, inutile ici) | sans clé : 30 requêtes par minute et 1 440 par jour, partagées entre les trois réseaux ; une page d'historique coûte environ 2 requêtes | Une seule file d'attente pour les trois réseaux. Au-delà du quota, la source refuse les requêtes (erreur 402 ou 430) et un message d'erreur s'affiche |
| Nœud public XRP Ledger (xrplcluster.com) | XRP : solde, historique des paiements en XRP, tag de destination, détail des transactions | aucune | non chiffrées (service communautaire à historique complet) | Jetons émis sur le XRP Ledger non listés. Liens vers livenet.xrpl.org. Autre nœud : `XRP_RPC_BASE` |
| toncenter.com (API v3) | TON : soldes TON et USDT, historique, commentaires, détail des transactions | facultative, gratuite (`TONCENTER_API_KEY`, obtenue auprès du robot Telegram officiel de toncenter) | sans clé : 1 requête par seconde ; avec clé, limite plus haute selon l'offre gratuite | Liens vers tonviewer.com |
| xmrchain.net | Monero : données publiques d'une transaction (date, bloc, frais, entrées et sorties) | aucune | non chiffrées ; une requête par seconde au plus depuis le serveur | Explorateur communautaire Monero ; interrogé seulement si le txid n'existe sur aucun autre réseau. La « preuve de paiement » (clé de transaction de la victime) n'est pas proposée : elle enverrait cette clé à ce tiers |
| Kraken (API publique) | cours en euros | aucune | 1 requête par seconde ; résultats gardés 6 heures en mémoire | cours journaliers (720 derniers jours), hebdomadaires au-delà |
| Liste OFAC SDN | sanctions | aucune | fichier public, environ 30 Mo, téléchargé une fois par semaine par GitHub Actions | |
| Listes officielles Binance, OKX, KuCoin | plateformes : adresses de dépôt et portefeuilles | aucune | fichiers publics (Binance : environ 335 Mo ; OKX : environ 110 Mo), téléchargés une fois par semaine par GitHub Actions ; index publié sur la branche `donnees-plateformes` (raw.githubusercontent.com) | Aucune licence de réutilisation publiée : données publiées par les plateformes pour que chacun les vérifie ; seules des empreintes sont conservées |
| Listes communautaires d'étiquettes (dawsbot, brianleect, Forta, MyEtherWallet, Ransomwhere) | plateformes, fraudes, rançongiciels, ponts, échanges | aucune | fichiers publics (GitHub, Zenodo) téléchargés une fois par semaine par GitHub Actions ; index publié sur la même branche ; le serveur ne lit que la tranche utile (environ 3 ko), 16 tranches à la fois au plus | Licences MIT et CC BY 4.0 ; étiquettes rangées par empreinte d'adresse : l'adresse consultée n'est jamais envoyée |
| Chainabuse | signalements | — | **désactivé** : 10 appels par mois en gratuit, conditions illisibles | Un accès « forces de l'ordre » se demande sur chainabuse.com/partner-contact |

Résultats vérifiés le 3 décembre 2026, en comparant avec des sources indépendantes (script `npm run verify:live`) :
- `bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq` : 0,18269271 BTC et 130 transactions, identiques sur Blockstream.
- `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa` : 57,72252135 BTC et 67 622 transactions, identiques sur Blockstream.
- `0xd8dA…6045` : 5,801590281237777884 ETH, 337,290488 USDT et 42,19105 USDC, identiques à un nœud Ethereum public interrogé en RPC.
- `TNiq9AXBp9EjUqhDhrwrfvAA8U3GUQZH81` (adresse inscrite sur la liste OFAC) : 416,036163 TRX et 212 922 804,915554 USDT, identiques à un nœud Tron public indépendant de TronGrid (publicnode.com).

### Offres gratuites : ce qu'il faut savoir

| Service | Limites | Conséquence |
|---|---|---|
| **Vercel Hobby** | 1 million d'appels de fonction par mois, 100 Go de trafic, 300 s maximum par fonction, une seule région | Usage limité par Vercel au **personnel ou non commercial** : point accepté par le porteur du projet. |
| Limite par visiteur | 60 requêtes par minute | Protège les quotas gratuits des sources si le site est ouvert à tous. |
| Stockage de l'appareil | plusieurs centaines de Mo en général (affiché dans « Paramètres ») | Les réponses brutes sont conservées sans doublon. |
| GitHub Actions | gratuit pour les tests de ce dépôt | |

## 5. Confidentialité et sécurité

- **Aucune requête vers une blockchain ne part du navigateur.** Tout passe par le serveur (routes `/api`). La politique de sécurité du site (CSP) interdit toute connexion vers un autre domaine.
- **Aucun outil d'analytics, aucun script tiers, aucune police externe.** Le site utilise les polices du téléphone.
- **Les adresses consultées ne figurent dans aucune URL envoyée au serveur.**
  - La page de fiche utilise `/adresse#…` : la partie après `#` reste dans le téléphone.
  - Les appels à l'API se font en POST, adresse dans le corps de la requête.
  - Les journaux d'accès de Vercel ne contiennent donc aucune adresse.
  - Les liens vers les explorateurs ne transmettent pas la page d'origine (`no-referrer`).
- **Aucune donnée d'enquête n'est conservée sur le serveur.**
  - Les dossiers, le journal et les réponses brutes sont stockés uniquement dans l'appareil de l'utilisateur.
  - Le serveur garde en mémoire, quelques minutes, les réponses publiques des blockchains (cache), pour ménager les sources.
- **Journal signé** :
  - chaque consultation (réseau ou cache) est horodatée et signée par le serveur (HMAC-SHA256 avec `APP_SECRET`) ;
  - elle comprend l'adresse, la source, l'URL interrogée (clé masquée) et l'empreinte SHA-256 de la réponse ;
  - modifier un enregistrement, même dans le fichier exporté, rend sa signature invalide.
- **Mode hors ligne** : le service worker (`public/sw.js`) ne traite que les requêtes vers le site lui-même, ne met jamais en cache les appels à l'API (POST) et range les pages sans leur fragment `#` : aucune adresse n'y est enregistrée. La dernière fiche ouverte (pour « Reprendre ») est gardée dans le navigateur, comme les dossiers.
- **Clés d'API** : uniquement dans les variables d'environnement Vercel, jamais envoyées au navigateur.
- **Accès** :
  - libre, ou protégé par `APP_PASSWORD` (cookie signé, valable 7 jours) ;
  - au plus 10 essais de mot de passe par quart d'heure ;
  - toutes les entrées sont validées (zod) ;
  - les requêtes venant d'un autre site sont refusées.

## 6. Remplacer une source publique par un nœud personnel

Changez uniquement les variables d'environnement, sans toucher au code :
- Bitcoin : `BTC_API_BASE` pointe vers votre instance mempool ou Esplora (ex. `https://mon-noeud/api`).
- Ethereum : `ETH_API_BASE` pointe vers votre instance Blockscout.
- Tron : `TRON_API_BASE` pointe vers un nœud qui expose l'API TronGrid v1.
- XRP : `XRP_RPC_BASE` pointe vers votre nœud `rippled` (JSON-RPC, historique complet nécessaire).

Un autre type de source s'ajoute dans `src/lib/providers/`, derrière l'interface commune `ChainProvider`.

## 7. Développement (sur ordinateur, facultatif)

```bash
npm ci
cp .env.example .env.local   # puis renseigner au moins APP_SECRET
npm run dev                  # http://localhost:3000
npm test                     # tests unitaires (réponses d'API enregistrées, dossiers locaux simulés)
npm run typecheck            # vérification des types
npm run lint                 # règles de code
npm run format               # remise en forme automatique (Prettier)
npm run verify:live          # contrôle sur les vraies API publiques (avec contrôle croisé Tron)
npx tsx scripts/import-labels.mts   # régénère src/data/labels.json (liste OFAC)
npx tsx scripts/import-community-labels.mts /tmp/index   # construit l'index des listes communautaires
```

Les tests tournent aussi automatiquement sur GitHub à chaque envoi de code : onglet **Actions** du dépôt.

Organisation du code, règles à respecter et façon de proposer une modification : [CONTRIBUTING.md](CONTRIBUTING.md). Signaler une faille de sécurité : [SECURITY.md](SECURITY.md). Changements notables : [CHANGELOG.md](CHANGELOG.md).

## 8. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Configuration incomplète : définissez APP_SECRET » | variable absente ou trop courte | section 2, étape 3, puis **Deployments → ⋯ → Redeploy** |
| Dossiers disparus | données du navigateur effacées, navigation privée, autre navigateur ou autre appareil | réimporter le dernier fichier exporté (Dossiers → Importer un dossier) |
| « Signature invalide » à la vérification | enregistrement modifié, ou `APP_SECRET` changé depuis | conserver le fichier d'origine ; ne jamais changer `APP_SECRET` |
| Le mot de passe est redemandé | session expirée (7 jours) ou autre appareil | ressaisir le mot de passe |
| « La source … limite le nombre de requêtes » | limite de l'API publique atteinte | patienter le délai indiqué ; les réponses déjà obtenues restent en cache |

## Licences

Le code de Kryptoflux est publié sous **licence MIT** (fichier [LICENSE](LICENSE)).

Bibliothèques utilisées, toutes libres :
- licence MIT : Next.js, React, @xyflow/react (graphe) et ses dépendances zustand, classcat et react-compiler-runtime, zod, @noble/hashes, @scure/base, clsx, tailwind-merge, Tailwind CSS, Vitest, Prettier (mise en forme du code, développement uniquement) ;
- licence Apache-2.0 : class-variance-authority, jsQR (lecture des QR codes, chargée seulement à l'ouverture du lecteur), fake-indexeddb (tests uniquement) ;
- lecture du texte d'une photo (chargée seulement si l'image n'a pas de QR code) : onnxruntime-web et onnxruntime-common (MIT, seuls leurs fichiers `dist` sont servis) ; modèles PP-OCRv5 mobile de PaddleOCR (Apache-2.0), redistribués sans modification par le paquet npm pdfmarkdown-ppocrv5-models (Apache-2.0, fichiers de données seulement, licence jointe au paquet) ;
- dépendances installées avec onnxruntime-web mais ni servies ni exécutées par le site (elles ne figurent pas dans ses fichiers `dist`) : flatbuffers et long (Apache-2.0), protobufjs et @protobufjs/* (BSD-3-Clause), platform (MIT), guid-typescript (ISC, licence permissive équivalente à MIT, signalée car hors de la liste MIT / Apache / BSD).

Les composants d'interface reprennent le style de shadcn/ui (MIT) et sont écrits dans le dépôt.

Icônes des réseaux et des jetons : [web3icons](https://github.com/0xa3k5/web3icons) (licence MIT, © 2024 0xa3k5), fichiers SVG copiés sans modification dans `public/crypto/` avec leur licence (`public/crypto/LICENSE.txt`) ; servis par le site lui-même, aucun chargement externe. Les noms et logos restent des marques de leurs titulaires et ne servent qu'à désigner le réseau ou le jeton.

Le PDF est produit par un petit générateur écrit dans le dépôt (`src/lib/pdf/writer.ts`), sans bibliothèque : les générateurs PDF courants (jsPDF, pdf-lib) dépendent de `pako`, sous licence « MIT et Zlib », hors de la liste MIT / Apache / BSD retenue. Il utilise les polices standard du format PDF (Helvetica), rien n'est embarqué ni téléchargé. Les largeurs de caractères (`src/lib/pdf/metrics.ts`) sont extraites des fichiers de métriques AFM d'Adobe, librement redistribuables avec leur notice, reproduite dans le fichier.
