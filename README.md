# Traceur crypto en sources ouvertes

Outil web qui suit des fonds de transaction en transaction à partir d'une adresse de portefeuille. Il n'utilise que des sources ouvertes et gratuites. Il s'utilise **depuis un téléphone ou un ordinateur, avec une simple adresse internet** : rien à installer.

> Document d'aide à l'analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être confirmées par réquisition.

## État d'avancement

| Phase | Contenu | État |
|---|---|---|
| 1 | Recherche, fiche adresse, transactions Bitcoin et Ethereum (ETH, USDT, USDC, ERC-20) | ✅ |
| 1 bis | Dossiers enregistrés dans l'appareil, export et import en fichier, journal signé, accès libre ou par mot de passe | ✅ |
| 2 | Tron (TRX, USDT TRC-20), import des étiquettes (OFAC, listes libres), badges et alerte sanctions | à venir |
| 3 | Graphe des flux, notes et niveaux de certitude sur les flux | à venir |
| 4 | Exports CSV et PDF avec empreinte SHA-256 | à venir |

---

## 1. Principe

- **Pour les utilisateurs** : ils ouvrent l'adresse du site (ex. `https://traceur-xxxx.vercel.app`) sur un téléphone ou un ordinateur. Rien d'autre à faire.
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
   | `BLOCKSCOUT_API_KEY` | clé gratuite (dev.blockscout.com) | facultatif |

   - **Sans `APP_PASSWORD`**, toute personne qui connaît l'adresse du site peut l'utiliser.
   - **Avec `APP_PASSWORD`**, le site demande ce mot de passe une fois par semaine et par appareil. Communiquez-le aux seules personnes autorisées.
   - **Ne changez plus `APP_SECRET`** une fois choisi : les journaux déjà signés ne seraient plus vérifiables.
   - Les autres variables sont décrites dans `.env.example`.
4. Touchez **Deploy**. Après environ une minute, Vercel donne l'adresse du site, du type `https://crypto-xxxx.vercel.app`. **C'est cette adresse qu'il faut partager.** Un nom plus lisible se choisit dans **Settings → Domains**, par exemple `traceur-gend.vercel.app` s'il est libre.
5. Facultatif : sur le téléphone, choisissez « Ajouter à l'écran d'accueil ». Le site s'ouvre alors comme une application, et iOS conserve mieux ses données.

**Branche publiée.** Vercel publie la branche principale (`main`). Pour publier une autre branche, fusionnez-la dans `main`, ou changez la branche publiée dans **Settings → Git → Production Branch**.

**Région.** Le fichier `vercel.json` fait exécuter le serveur à **Paris** (`cdg1`). L'offre Hobby n'autorise qu'une seule région.

## 3. Utilisation

- **Recherche** : collez une adresse. La blockchain est détectée automatiquement (Bitcoin `1…`, `3…`, `bc1…` ; Ethereum `0x…` ; Tron `T…`, prévu en phase 2). La somme de contrôle est vérifiée : une faute de frappe est signalée.
- **Fiche adresse** : solde, nombre de transactions, première et dernière activité, étiquettes connues avec leur source et leur niveau de certitude.
- **Transactions** : date et heure en **UTC**, montant exact (aucun arrondi), contreparties, txid avec lien vers un explorateur public. Pour Ethereum, choisissez ETH, USDT, USDC ou tous les jetons ERC-20. Disponibles aussi : filtres par période et par montant minimal, et « Charger plus ».
- **Bitcoin** : chaque transaction montre **toutes** ses entrées et sorties (bouton « Détail »). L'heuristique des entrées communes est seulement proposée, avec la mention **Probable** : aucun regroupement d'adresses n'est fait automatiquement. Les transactions qui ressemblent à un CoinJoin sont écartées de ce calcul.
- **Suivre les fonds** : touchez une contrepartie pour ouvrir sa fiche.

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
- **Importer** : rouvre un fichier exporté, sur le même appareil ou sur un autre (par exemple un ordinateur). L'intégrité est contrôlée à l'import. Un dossier déjà présent n'est jamais écrasé : une copie est créée.

**Important.** Les dossiers restent **dans l'appareil et le navigateur utilisés** ; ils ne sont envoyés nulle part. Le navigateur peut les effacer si vous videz ses données, utilisez la navigation privée ou n'utilisez pas le site pendant longtemps (sur iPhone : environ 7 jours sans visite si le site n'est pas sur l'écran d'accueil). **Exportez régulièrement** : le fichier exporté est la sauvegarde qui fait foi.

## 4. Sources de données et limites gratuites

Vérifiées le 3 décembre 2026.

| Source | Usage | Clé | Limites | Remarques |
|---|---|---|---|---|
| mempool.space | Bitcoin | aucune | non chiffrées ; erreur 429 en cas d'excès, bannissement possible si l'abus se répète | |
| Blockscout (eth.blockscout.com) | Ethereum, ERC-20 | facultative, gratuite sans carte (dev.blockscout.com) | avec clé : 100 000 crédits par jour, 5 requêtes par seconde | |
| TronGrid | Tron (phase 2) | gratuite | quotas non publiés ; erreur 429 ou 403 en cas d'excès | |
| Liste OFAC SDN | sanctions (phase 2) | aucune | fichier public | |
| Chainabuse | signalements | — | **désactivé** : 10 appels par mois en gratuit, conditions illisibles | Un accès « forces de l'ordre » se demande sur chainabuse.com/partner-contact |

Résultats vérifiés le 3 décembre 2026, en comparant avec des sources indépendantes (script `npm run verify:live`) :
- `bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq` : 0,18269271 BTC et 130 transactions, identiques sur Blockstream.
- `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa` : 57,72252135 BTC et 67 622 transactions, identiques sur Blockstream.
- `0xd8dA…6045` : 5,801590281237777884 ETH, 337,290488 USDT et 42,19105 USDC, identiques à un nœud Ethereum public interrogé en RPC.

### Offres gratuites : ce qu'il faut savoir

| Service | Limites | Conséquence |
|---|---|---|
| **Vercel Hobby** | 1 million d'appels de fonction par mois, 100 Go de trafic, 300 s maximum par fonction, une seule région | Usage limité par Vercel au **personnel ou non commercial** : point accepté par le porteur du projet. |
| Limite par visiteur | 60 requêtes par minute | Protège les quotas gratuits des sources si le site est ouvert à tous. |
| Stockage de l'appareil | plusieurs centaines de Mo en général (affiché dans « Dossiers ») | Les réponses brutes sont conservées sans doublon. |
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

Un autre type de source s'ajoute dans `src/lib/providers/`, derrière l'interface commune `ChainProvider`.

## 7. Développement (sur ordinateur, facultatif)

```bash
npm ci
cp .env.example .env.local   # puis renseigner au moins APP_SECRET
npm run dev                  # http://localhost:3000
npm test                     # tests unitaires (réponses d'API enregistrées, dossiers locaux simulés)
npm run verify:live          # contrôle sur les vraies API publiques
```

Les tests tournent aussi automatiquement sur GitHub à chaque envoi de code : onglet **Actions** du dépôt.

## 8. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Configuration incomplète : définissez APP_SECRET » | variable absente ou trop courte | section 2, étape 3, puis **Deployments → ⋯ → Redeploy** |
| Dossiers disparus | données du navigateur effacées, navigation privée, autre navigateur ou autre appareil | réimporter le dernier fichier exporté (Dossiers → Importer) |
| « Signature invalide » à la vérification | enregistrement modifié, ou `APP_SECRET` changé depuis | conserver le fichier d'origine ; ne jamais changer `APP_SECRET` |
| Le mot de passe est redemandé | session expirée (7 jours) ou autre appareil | ressaisir le mot de passe |
| « La source … limite le nombre de requêtes » | limite de l'API publique atteinte | patienter le délai indiqué ; les réponses déjà obtenues restent en cache |

## Licences

Bibliothèques utilisées, toutes libres :
- licence MIT : Next.js, React, zod, @noble/hashes, @scure/base, clsx, tailwind-merge, Tailwind CSS, Vitest ;
- licence Apache-2.0 : class-variance-authority, fake-indexeddb (tests uniquement).

Les composants d'interface reprennent le style de shadcn/ui (MIT) et sont écrits dans le dépôt.
