# Sécurité

## Signaler une faille

Si vous pensez avoir trouvé une faille de sécurité dans Kryptoflux, **ne la décrivez pas dans un ticket public**.

Utilisez le signalement privé de GitHub :
1. ouvrez l'onglet **Security** du dépôt ;
2. choisissez **Report a vulnerability** ;
3. décrivez la faille, la façon de la reproduire et son effet possible.

Seuls les responsables du dépôt voient ce signalement. La correction est préparée en privé, puis publiée.

## Ce qui est dans le périmètre

- Fuite d'une adresse consultée, d'une clé d'API ou d'une donnée de dossier vers le serveur, un journal ou un tiers.
- Contournement du mot de passe d'accès, de la limite d'essais ou de la signature du journal.
- Exécution de code dans la page (injection), requête vers un autre domaine malgré la politique de sécurité (CSP).
- Mise en cache, par le service worker, d'une donnée qui ne devrait pas l'être.

## Ce qui n'est pas une faille

- Les limites des offres gratuites des sources publiques (nombre de requêtes, réseaux réservés aux abonnés).
- Une étiquette inexacte dans une liste publique : la signaler à la source indiquée sur l'étiquette.

## Mesures en place

Elles sont décrites dans la section « Confidentialité et sécurité » du [README](README.md#5-confidentialité-et-sécurité).
