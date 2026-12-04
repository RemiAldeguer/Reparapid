# Réparapid — guide de reprise public

Mise à jour : **4 décembre 2026**, fuseau **Europe/Paris**.

Lire aussi [README.md](README.md), [TESTS.md](TESTS.md), les instructions AGENTS de la session et les documents référencés ci-dessous. Le code est la référence en cas de divergence. L’historique détaillé d’exploitation est conservé dans une copie locale privée, ignorée par Git ; ne pas le republier avec les sources.

## Produit et choix à préserver

Réparapid est la vitrine et l’outil de réparation de **Maxxi Games**, exploité par **VESTY GAMES 3**. L’interface est en français, les prix en EUR et la charte rouge/noir reprend le logo Réparapid. Les coordonnées professionnelles, mentions et liens sociaux sont gérés dans les sources et réglages existants ; ne pas inventer d’information commerciale ou juridique.

- L’accueil permet de rechercher et choisir directement une famille de console, sans demander d’abord sa marque. La grille présente trois colonnes sur grand écran, avec PS5, Switch 2 et Xbox Series en premier. Les variantes sont facultatives à l’étape 2 du formulaire ; conserver les anciens liens de modèles. Le champ accessoires et la section promotionnelle des familles ne sont plus affichés.
- Le formulaire suit console, version/panne puis compte client. Les suggestions de pannes et forfaits aident à décrire le problème ; le diagnostic de l’atelier confirme le prix. Le dépôt d’une demande n’encaisse aucun paiement. Une nouvelle demande commence **En attente d’envoi**.
- Le portail client présente la réparation et sa préparation d’envoi dans une vue partagée, sans filtres ni tris. La fiche imprimable comporte un talon à conserver et une partie à joindre au colis. Le suivi des étapes figure en haut, sous forme de frise. La destination doit être confirmée par le magasin avant envoi.
- Le backoffice conserve son thème Réparapid et les mêmes illustrations de consoles que la vitrine. Les demandes du site disposent d’une vue Liste et de transitions de réception, diagnostic, réparation, vérifications et restitution. Les onglets Journal et inscription d’administrateurs ne sont plus proposés. Les fonctions historiques de pièces clients restent compatibles avec les données, sans les réintroduire dans le parcours Réparapid.
- En diagnostic, le magasin décrit une intervention réparable et son prix. Le client accepte ou refuse. Les frais de retour après refus sont saisis par le magasin pour chaque dossier et réglés par virement. Pour un appareil irréparable, l’atelier peut proposer un rachat pour pièces ou un retour. Le silence du client n’est jamais une acceptation.
- **Virements bancaires** est un véritable onglet. Les coordonnées enregistrées alimentent le diagnostic et sont figées dans les propositions publiées ; les instructions manuelles restent prioritaires. Le client voit le montant et un libellé propre au dossier pour le devis accepté ou les frais de retour, sans cumul automatique. Un règlement déjà enregistré ne doit pas être demandé à nouveau.
- Après réparation, le client choisit retrait en magasin ou expédition ; l’expédition d’une console réparée est incluse, sans frais supplémentaires. Ce choix n’efface pas les règles distinctes des retours après refus.
- Les e-mails suivent les événements du dossier pour le client et le magasin, avec activation par événement/destinataire et prévisualisation dans le backoffice. Sur OVH, la clé Resend et l’expéditeur restent à configurer ; les envois sont désactivés. Le routage privé vers la seule boîte de test demandée est conservé. Ne pas le lever sans instruction explicite et ne pas envoyer de mail réel pour une recette.
- Les CGU/CGV et leurs versions partagées sont dans les sources légales. Le parcours applicatif de rétractation a été retiré à la demande de l’utilisateur ; conserver les preuves historiques sans les réécrire. Le médiateur et les autres mentions encore non confirmées ne doivent pas être inventés. Ne pas présenter ces textes comme une certification juridique.

## Carte du code

| Partie | Référence |
| --- | --- |
| Règles, transitions, coûts, stock, paiements et pièces clients | `src/domain.ts` |
| Routage et application | `src/main.tsx`, `src/App.tsx` |
| Vitrine, formulaire et portail | `src/public-home.tsx`, `src/repair-intake.tsx`, `src/client-portal.tsx` |
| Serveur Node et Worker | `server/application.mjs`, `cloudflare/worker.mjs` |
| Production OVH PRO PHP/MySQL | `ovh/php/`, [construction et exploitation](ovh/README.md), [transfert D1](ovh/MIGRATION_OUTILS.md) |
| Contrats des propositions et restitutions | modules de propositions/récupération du domaine et de `server/` |
| E-mails et préférences | modules `server/notification-*` et `server/repair-notifications.mjs` |
| SEO et pages historiques | `src/repair-guides-manifest.mjs`, `src/legacy-site-manifest.mjs`, `scripts/generate-repair-guides.mjs` |
| Consentement et suivi public | `src/site-consent.js`, `src/site-privacy-policy.mjs`, `src/site-tracking.mjs` |
| En-têtes et fichiers publics | `server/response-security.mjs`, `server/public-assets.mjs` |

## Invariants techniques

Adapter Node et Worker ensemble quand un contrat serveur change, ainsi que la cible PHP lorsqu’elle implémente ce contrat ; maintenir les tests différentiels. Conserver l’isolation des ateliers, les projections limitées du portail, les contrôles de propriétaire, sessions, CSRF et sauvegardes atomiques avec révision. Ne pas exporter les notes ou objets de paiement internes vers le portail.

Distinguer coût courant/reçu, stock/pièce client, disponible/livré et zéro/valeur absente. Ne pas déplacer une règle métier dans l’interface pour contourner le domaine. Ne jamais réinitialiser une production pour une recette : les tests utilisent des bases temporaires et des données fictives. SQLite local, D1 locale et D1 distante sont indépendants.

Les secrets appartiennent à l’hébergement et aux fichiers locaux ignorés, jamais aux variables `VITE_*`, assets, journaux de tests ou documentation publique. La liste stricte de fichiers publics, les contrôles de chemins et de liens symboliques doivent rester en place. Corriger les sources, pas `dist/` ni `tests/.compiled/`.

## Consentement et statistiques

Le bootstrap est injecté en premier dans le head de l’accueil et des **144 pages statiques**, sans charger l’application administrative dans les articles. La régénération est idempotente : elle ne duplique pas le panneau.

**Tout refuser**, **Tout accepter** et **Personnaliser** sont disponibles dès la première visite publique. Les finalités GA4 et Clarity sont indépendantes et désactivées par défaut. Le bouton **Cookies** permet de modifier le choix ; sa durée est de 180 jours. Le retrait désactive les balises, demande l’effacement des cookies de mesure accessibles et recharge le document, sans toucher aux sessions.

Les identifiants publics `PUBLIC_GA4_ID` et `PUBLIC_CLARITY_ID` sont lus à la compilation avec `PUBLIC_SITE_ORIGIN`. Aucun secret d’API n’est nécessaire. Valeur absente : fournisseur inactif ; valeur invalide : build refusé. Ne jamais déployer d’identifiant fictif.

Le suivi est limité à une liste positive de pages publiques. Formulaire, comptes, backoffice, URL à paramètres libres et politique de cookies sont exclus. Un changement de périmètre recharge un document avant le rendu privé lorsque les fournisseurs sont configurés. GA4 reçoit des URL normalisées et refuse les fonctions publicitaires. Clarity utilise consentv2 et masque le contenu. Aucun script ou ping fournisseur avant accord.

**État des comptes :** leur création est autorisée, mais attend encore la validation du compte propriétaire et des conditions. Les intégrations publiées restent inactives. Ne pas annoncer de propriété créée ou de réception de données sans vérification. [Configuration et limites](docs/consentement-statistiques.md).

## SEO et migration OVH

Les chemins historiques sont inventoriés dans [le plan SEO](docs/seo/migration-reparapid.md). Conserver les pages canoniques et les redirections précises ; ne pas rediriger toutes les URL inconnues vers l’accueil. Les alias médias ne s’activent qu’une fois les fichiers effectivement servis et vérifiés sur la cible. `PUBLIC_SITE_ORIGIN` doit aligner canonical, sitemap et liens de la publication.

Le **4 décembre 2026**, le nouveau site remplace WordPress sur **https://reparapid.fr**, entièrement sur **l’offre OVH PRO existante**, avec PHP/MySQL, sans VPS ni nouvel abonnement. L’accueil répond 200 avec le HTML du paquet vérifié ; l’API publique répond 200, les accès privés anonymes 401 et `www` redirige en 308. Les DNS du domaine principal, de `www` et les MX n’ont pas changé ; seuls les A/AAAA du sous-domaine de recette avaient été ajoutés.

La source Cloudflare a été gelée avant l’export final. L’import MySQL transactionnel a préservé les comptes, profils scrypt, révisions, dossiers, préférences et historiques d’e-mails ; une comparaison exacte après import a précédé l’activation des écritures OVH. Les anciennes sessions et les leases ne sont pas repris. OVH est désormais la seule cible d’écriture. L’ancien Worker est désormais une redirection stateless vérifiée : GET/HEAD publics en 308 vers le domaine final, anciennes API en 410 `no-store`, sans accès à la D1 ni assets ou CRON actifs. Le binding et la base D1 restent conservés pour récupération.

Le paquet sépare `public/`, `app/` et `private/` ; **325 fichiers** ont été vérifiés à distance. Le dossier principal imposé par OVH contient uniquement trois fichiers réguliers : `.htaccess`, `.ovhconfig` et un relais `index.php` vers le point d’entrée de la release hors de cette racine web. Aucun lien symbolique ne sert de racine. WordPress est conservé hors du chemin publié. **PHP 8.4.28/64 bits**, ses extensions et HTTPS sont vérifiés en CLI/FPM ; les sondes temporaires ont été supprimées.

Le mode privé `database.tlsMode=encrypted`, expressément autorisé pour cette offre, impose un chiffrement constaté avant toute requête métier, sans vérifier chaîne/nom du certificat. Aucun repli en clair ; `verify-full` reste le défaut des autres installations. **19 suites PHP et neuf contrôles TLS locaux** ont réussi, avec refus avant authentification d’un serveur sans TLS. Les résultats Node/Worker précédents restent datés dans [TESTS.md](TESTS.md). Audit live réussi : **444 entrées d’assets** conformes par taille/SHA-256 (144 via leur alias canonique), **604 redirections** exactes, **18 contrôles de confidentialité** et **cinq réponses HTTP/2 gzip** conformes. Le conflit de `Content-Length` manuel a été corrigé. Dans le navigateur, accueil, refus des cookies, choix PS5 puis étape 2 et écran de connexion fonctionnent, sans erreur console ; aucune nouvelle connexion authentifiée de production n’est revendiquée.

Les sauvegardes finales WordPress et D1 sont conservées en privé. L’archive finale WordPress a été prise sous maintenance, sans modification pendant la lecture : empreinte, CRC gzip jusqu’à EOF, chemins et fichiers requis vérifiés ; les liens symboliques n’ont pas été suivis. Elle remplace la copie initiale prise en activité comme référence de retour arrière. Ne jamais republier les archives, accès ou identifiants techniques.

Après toute nouvelle écriture OVH, un retour arrière exige de geler cette cible, sauvegarder et rapprocher ses nouvelles données ; **ne jamais réactiver aveuglément l’ancienne D1**. La clé Resend est volontairement différée : le site fonctionne, les envois restent désactivés et le destinataire privé de test est préservé. Analytics et Clarity restent inactifs sans identifiants vérifiés. [Procédure et retour arrière](docs/migration-ovh.md).

## Vérification et publication

Utiliser la version Node indiquée dans `package.json`. Commandes de référence : `npm test` et `npm run build`. Développement : `npm run dev:server` puis `npm run dev` ; l’interface est sur le port 5173. Le panneau commun est ajouté au build final par le générateur.

Au 1er décembre : **787 tests réussis**, TypeScript et build de **133 modules / 160 fichiers publics** validés, puis 29 tests ciblés de confidentialité/génération réussis. Une seconde génération conserve les mêmes fichiers et empreintes. La version publiée a été comparée au build ; les espaces privés restent protégés. Recette bureau et mobile détaillée dans [TESTS.md](TESTS.md). Les fournisseurs externes sont simulés dans les tests tant que leurs comptes ne sont pas finalisés.

Pour une publication autorisée, utiliser la configuration locale dédiée selon les instructions AGENTS, préserver les données et secrets, contrôler la version et les assets servis. Ne jamais confondre le modèle de configuration public avec la configuration privée de production.
