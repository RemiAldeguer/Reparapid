# Réparapid — guide de reprise public

Mise à jour : **3 décembre 2026**, fuseau **Europe/Paris**.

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
- Les e-mails suivent les événements du dossier pour le client et le magasin, avec activation par événement/destinataire et prévisualisation dans le backoffice. Resend et le destinataire de test sont configurés côté serveur. Conserver le mode de test existant tant que l’utilisateur n’a pas demandé sa levée. Aucun envoi réel pour une recette.
- Les CGU/CGV et leurs versions partagées sont dans les sources légales. Le parcours applicatif de rétractation a été retiré à la demande de l’utilisateur ; conserver les preuves historiques sans les réécrire. Le médiateur et les autres mentions encore non confirmées ne doivent pas être inventés. Ne pas présenter ces textes comme une certification juridique.

## Carte du code

| Partie | Référence |
| --- | --- |
| Règles, transitions, coûts, stock, paiements et pièces clients | `src/domain.ts` |
| Routage et application | `src/main.tsx`, `src/App.tsx` |
| Vitrine, formulaire et portail | `src/public-home.tsx`, `src/repair-intake.tsx`, `src/client-portal.tsx` |
| Serveur Node et Worker | `server/application.mjs`, `cloudflare/worker.mjs` |
| Cible OVH PRO PHP/MySQL, en recette | `ovh/php/`, [construction et exploitation](ovh/README.md), [transfert D1](ovh/MIGRATION_OUTILS.md) |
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

La cible demandée reste **100 % OVH sur l’offre PRO actuelle**, en PHP/MySQL, sans VPS ni nouvel abonnement. Seuls les A/AAAA du nouveau sous-domaine de recette ont été ajoutés. Domaine principal, `www` et MX inchangés : WordPress répond en HTTP 200 et `www` en 301, avec TLS valide. La migration n’est pas prête à basculer.

Le portage `ovh/php/` conserve les contrats métier/API ; `ovh/scripts/` prépare données et paquet. Sodium conserve les deux profils scrypt ; l’import préserve comptes et historiques, exclut les anciennes sessions. Les inscriptions d’ateliers restent désactivées. Le **3 décembre**, **19 suites PHP/MySQL** et **794 tests Node/Worker** ont réussi sur des environnements temporaires et données fictives, sans e-mail réel : résultat local daté, pas une recette OVH complète.

Le paquet sépare `public/`, `app/` et `private/` : **325 fichiers vérifiés à distance**, isolés et non exposés, dont le build pour `https://reparapid.fr` et ses 145 documents HTML. **PHP 8.4.28, 64 bits**, avec `pdo_mysql`, `sodium`, `curl`, `mbstring`, `intl`, `mysqlnd` et `openssl`, est validé en CLI et FPM web. La configuration globale de WordPress est inchangée ; la sonde limitée par IP et expiration est supprimée. Pare-feu de recette activé : User-Agent curl standard refusé en 403, User-Agent de navigateur en 200. Les lots d’e-mails restent bornés ; le CRON mutualisé est au mieux horaire.

Zone DNS complète, SQL et fichiers WordPress sauvegardés en privé ; archives gzip contrôlées. L’archive initiale des fichiers, prise en activité, signale un répertoire modifié : refaire une sauvegarde finale cohérente avant bascule. La délégation technique au compte OVH personnel, explicitement autorisée, couvre domaine, DNS et hébergement sans facturation ; ces accès restent distincts du backoffice.

Les connexions PDO de l’application, du CRON et de l’import exigent désormais une CA authentifiée hors boucle locale, vérifient chaîne/nom et refusent un transport non chiffré. Quatre essais TLS réels locaux valident cette protection. Le paquet incluant ce correctif est transféré dans un nouveau dossier isolé : 325 fichiers conformes, 18 fichiers PHP sans erreur de syntaxe et chargement du bootstrap/contrôle TLS vérifié en FPM, sans connexion SQL. HTTPS de recette désormais vérifié en HTTP 200 avec validation TLS stricte. Le certificat MySQL reste auto-signé sans nom correspondant : ce point bloque encore la bascule. Assistance OVH sollicitée avec autorisation pour une connexion MySQL vérifiée ; **aucun mot de passe SQL transmis**. Aucun import de schéma/données, gel de source ni bascule effectué. Ne pas annoncer de migration terminée.

Ne pas supposer qu’un hébergement statique peut exécuter l’API. La conversion Node/SQLite doit préserver les comptes et les données du Worker, dont les formats et profils d’authentification diffèrent. Éviter les doubles écritures et doubles envois d’e-mails ; conserver un retour arrière. [Procédure OVH](docs/migration-ovh.md).

## Vérification et publication

Utiliser la version Node indiquée dans `package.json`. Commandes de référence : `npm test` et `npm run build`. Développement : `npm run dev:server` puis `npm run dev` ; l’interface est sur le port 5173. Le panneau commun est ajouté au build final par le générateur.

Au 1er décembre : **787 tests réussis**, TypeScript et build de **133 modules / 160 fichiers publics** validés, puis 29 tests ciblés de confidentialité/génération réussis. Une seconde génération conserve les mêmes fichiers et empreintes. La version publiée a été comparée au build ; les espaces privés restent protégés. Recette bureau et mobile détaillée dans [TESTS.md](TESTS.md). Les fournisseurs externes sont simulés dans les tests tant que leurs comptes ne sont pas finalisés.

Pour une publication autorisée, utiliser la configuration locale dédiée selon les instructions AGENTS, préserver les données et secrets, contrôler la version et les assets servis. Ne jamais confondre le modèle de configuration public avec la configuration privée de production.
