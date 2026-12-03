# Traceur crypto en sources ouvertes

Outil web, pensé pour le téléphone, qui suit des fonds de transaction en transaction à partir d'une adresse de portefeuille, en n'utilisant que des sources ouvertes et gratuites.

> Document d'aide à l'analyse établi à partir de sources ouvertes. Les attributions sont indicatives et doivent être confirmées par réquisition.

## État d'avancement

| Phase | Contenu | État |
|---|---|---|
| 1 | Recherche, fiche adresse, transactions Bitcoin et Ethereum (ETH, USDT, USDC, ERC-20) | ✅ |
| 2 | Tron (TRX, USDT TRC-20), import des étiquettes (OFAC, listes libres), badges et alerte sanctions | à venir |
| 3 | Graphe des flux, dossiers, notes, niveaux de certitude, journal d'audit consultable | à venir |
| 4 | Exports CSV et PDF avec empreinte SHA-256 | à venir |

---

## 1. Ce qu'il faut (tout est gratuit, sans carte bancaire)

- Un compte **GitHub**, qui héberge le code (déjà en place).
- Un compte **Supabase**, offre gratuite : base de données et connexion par e-mail.
- Un compte **Vercel**, offre Hobby gratuite : hébergement du site.

Tout se fait depuis le navigateur du téléphone. Conseil : sur les sites Supabase et Vercel, activez « Version ordinateur » dans le menu du navigateur si un bouton n'apparaît pas.

## 2. Supabase : créer la base (environ 10 minutes)

1. Allez sur **supabase.com**, puis « Start your project ». Connectez-vous avec GitHub.
2. « New project » :
   - Name : `traceur` ;
   - Database password : cliquez « Generate » et conservez-le dans un endroit sûr ;
   - Region : **West EU (Paris)** ;
   - offre **Free**.
3. Attendez environ 2 minutes que le projet soit prêt.
4. **Créer les tables.** Dans le dépôt GitHub, ouvrez `supabase/migrations/20261203000001_phase1.sql`, touchez « Raw » et copiez tout le texte. Dans Supabase, menu **SQL Editor**, puis « New query » : collez le texte et touchez **Run**. Le résultat attendu est « Success. No rows returned ».
5. **Créer votre compte utilisateur.** Menu **Authentication → Users → Add user → Create new user** : saisissez votre adresse e-mail et cochez « Auto Confirm User ». Le mot de passe ne servira pas.
6. **Fermer les inscriptions.** Menu **Authentication → Sign In / Providers** : désactivez **« Allow new users to sign up »**. Personne d'autre ne pourra créer de compte.
7. **Modèle d'e-mail du lien magique** (indispensable sur téléphone). Menu **Authentication → Emails → Magic Link**. Remplacez le lien du modèle par :
   ```
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Se connecter</a>
   ```
   Pourquoi : sans ce changement, le lien ne fonctionne que dans le navigateur qui l'a demandé. Or, sur téléphone, l'application de messagerie ouvre souvent un autre navigateur.
8. **Récupérer les clés.** Menu **Project Settings → API** (ou bouton « Connect ») : notez la **Project URL** et la clé publique (**anon** / **publishable**). Ne communiquez jamais la clé « service_role » / « secret ».

## 3. Vercel : mettre le site en ligne (environ 10 minutes)

1. Allez sur **vercel.com**, puis « Sign Up » et choisissez **Hobby**. Connectez-vous avec GitHub.
2. « Add New… → Project ». Importez le dépôt `crypto` (autorisez Vercel à y accéder si demandé).
3. Avant de déployer, ouvrez **Environment Variables** et ajoutez :

   | Nom | Valeur |
   |---|---|
   | `SUPABASE_URL` | la Project URL notée à l'étape 2.8 |
   | `SUPABASE_ANON_KEY` | la clé publique anon / publishable |
   | `ALLOWED_EMAILS` | votre adresse e-mail (plusieurs : séparées par des virgules) |
   | `SITE_URL` | à remplir après le premier déploiement (voir l'étape 5) |

   Les autres variables sont facultatives : voir `.env.example`.
4. Touchez **Deploy**. Vercel construit le site en environ 1 minute, puis vous donne une adresse du type `https://crypto-xxxx.vercel.app`.
5. Dans Vercel, **Settings → Environment Variables** : renseignez `SITE_URL` avec cette adresse, sans `/` final. Puis **Deployments → ⋯ → Redeploy**.
6. Dans Supabase, **Authentication → URL Configuration** :
   - Site URL : la même adresse ;
   - Redirect URLs : ajoutez `https://crypto-xxxx.vercel.app/**`.
7. Ouvrez le site, saisissez votre e-mail et ouvrez le lien reçu. Vous êtes connecté.

**Branche déployée.** Vercel publie la branche principale (`main`). Pour publier une autre branche, fusionnez-la dans `main`, ou changez de branche dans Vercel (**Settings → Git → Production Branch**).

**Région.** Le fichier `vercel.json` fait exécuter les fonctions serveur à **Paris** (`cdg1`). L'offre Hobby autorise une seule région, au choix.

## 4. Utilisation

- **Recherche** : collez une adresse. La blockchain est détectée automatiquement (Bitcoin `1…`, `3…`, `bc1…` ; Ethereum `0x…` ; Tron `T…`, prévu en phase 2). La somme de contrôle est vérifiée : une faute de frappe est signalée.
- **Fiche adresse** : solde, nombre de transactions, première et dernière activité, étiquettes connues avec leur source et leur niveau de certitude.
- **Transactions** : date et heure en **UTC**, montant exact (aucun arrondi), contreparties, txid avec lien vers un explorateur public. Pour Ethereum, choisissez ETH, USDT, USDC ou tous les jetons ERC-20. Disponibles aussi : filtres par période et par montant minimal, et « Charger plus ».
- **Bitcoin** : chaque transaction montre **toutes** ses entrées et sorties (bouton « Détail »). L'heuristique des entrées communes est seulement proposée, avec la mention **Probable** : aucun regroupement d'adresses n'est fait automatiquement. Les transactions qui ressemblent à un CoinJoin sont écartées de ce calcul.
- **Suivre les fonds** : touchez une contrepartie pour ouvrir sa fiche.

## 5. Sources de données et limites gratuites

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
| **Supabase Free** | base de 500 Mo, 5 Go de trafic par mois, 2 projets actifs, **pause après 7 jours sans activité** | Si la base est en veille, le site affiche « Base de données en veille ». Pour la réveiller : supabase.com, ouvrir le projet, puis « Restore project ». |
| Supabase, e-mails | service d'envoi intégré : **2 e-mails par heure**, uniquement aux membres du projet | Suffisant pour un utilisateur. Pour plusieurs comptes, il faut un service SMTP (Authentication → Emails → SMTP). |
| **Vercel Hobby** | 1 million d'appels de fonction par mois, 100 Go de trafic, 300 s maximum par fonction, une seule région | Usage limité par Vercel au **personnel ou non commercial** : point accepté par le porteur du projet. |
| GitHub Actions | gratuit pour les tests de ce dépôt | |

**Taille de la base.** Chaque réponse d'API est archivée telle quelle, sans doublon, pour que son empreinte SHA-256 reste vérifiable. Postgres compresse automatiquement ce texte. Une page de 50 transactions Ethereum occupe quelques centaines de Ko avant compression. Surveillez l'espace dans Supabase (**Project Settings → Usage**).

## 6. Confidentialité et sécurité

- **Aucune requête vers une blockchain ne part du navigateur.** Tout passe par le serveur (routes `/api`). La politique de sécurité du site (CSP) interdit toute connexion vers un autre domaine.
- **Aucun outil d'analytics, aucun script tiers, aucune police externe.** Le site utilise les polices du téléphone.
- **Les adresses consultées ne figurent dans aucune URL envoyée au serveur.**
  - La page de fiche utilise `/adresse#…` : la partie après `#` reste dans le téléphone.
  - Les appels à l'API se font en POST, adresse dans le corps de la requête.
  - Les journaux d'accès de Vercel ne contiennent donc aucune adresse.
  - Les liens vers les explorateurs ne transmettent pas la page d'origine (`no-referrer`).
- **Cache et archive dans Supabase**, propres à chaque utilisateur (Row Level Security).
- **Journal d'audit** : chaque consultation, réseau ou cache, est horodatée avec l'adresse, la source, l'URL interrogée (clé masquée) et l'empreinte SHA-256 de la réponse. La base **interdit toute modification ou suppression** du journal, même par l'administrateur.
- **Clés d'API** : uniquement dans les variables d'environnement Vercel, jamais envoyées au navigateur. La clé `service_role` de Supabase ne sert qu'aux scripts d'import de la phase 2 (secrets GitHub).
- **Authentification** : lien magique, comptes créés uniquement par vous, liste `ALLOWED_EMAILS`. Toutes les entrées sont validées (zod).

## 7. Remplacer une source publique par un nœud personnel

Changez uniquement les variables d'environnement, sans toucher au code :
- Bitcoin : `BTC_API_BASE` pointe vers votre instance mempool ou Esplora (ex. `https://mon-noeud/api`).
- Ethereum : `ETH_API_BASE` pointe vers votre instance Blockscout.

Un autre type de source s'ajoute dans `src/lib/providers/`, derrière l'interface commune `ChainProvider`.

## 8. Développement (sur ordinateur, facultatif)

```bash
npm ci
cp .env.example .env.local   # puis compléter
npm run dev                  # http://localhost:3000
npm test                     # tests unitaires (réponses d'API enregistrées dans tests/fixtures)
npm run test:db              # migrations + Row Level Security sur un Postgres local
npm run verify:live          # contrôle sur les vraies API publiques
```

Les tests tournent aussi automatiquement sur GitHub à chaque envoi de code : onglet **Actions** du dépôt.

## 9. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Base de données en veille » | projet Supabase en pause (7 jours sans activité) | supabase.com, projet, « Restore project » |
| « Configuration incomplète » | variables Vercel manquantes | section 3, étape 3, puis Redeploy |
| Le lien de connexion renvoie vers « Lien invalide » | modèle d'e-mail non modifié, ou lien expiré | section 2, étape 7 ; redemander un lien |
| Pas d'e-mail reçu | limite de 2 e-mails par heure, ou adresse absente de la liste autorisée | patienter ; vérifier `ALLOWED_EMAILS` et l'utilisateur dans Supabase |
| « La source … limite le nombre de requêtes » | limite de l'API publique atteinte | patienter le délai indiqué ; les réponses déjà obtenues restent en cache |

## Licences

Bibliothèques utilisées, toutes libres :
- licence MIT : Next.js, React, @supabase/ssr, @supabase/supabase-js, zod, @noble/hashes, @scure/base, clsx, tailwind-merge, Tailwind CSS, Vitest ;
- licence Apache-2.0 : class-variance-authority.

Les composants d'interface reprennent le style de shadcn/ui (MIT) et sont écrits dans le dépôt.
