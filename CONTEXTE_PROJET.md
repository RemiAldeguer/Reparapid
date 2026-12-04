# Réparapid — guide de reprise public

Mise à jour : **4 décembre 2026**, fuseau **Europe/Paris**.

Lire aussi [README.md](README.md), [TESTS.md](TESTS.md), les instructions AGENTS de la session et les documents référencés ci-dessous. Le code est la référence en cas de divergence. L’historique détaillé d’exploitation est conservé dans une copie locale privée, ignorée par Git ; ne pas le republier avec les sources.

## Produit et choix à préserver

Réparapid est la vitrine et l’outil de réparation de **Maxxi Games**, exploité par **VESTY GAMES 3**. L’interface est en français, les prix en EUR et la charte rouge/noir reprend le logo Réparapid. Les coordonnées professionnelles, mentions et liens sociaux sont gérés dans les sources et réglages existants ; ne pas inventer d’information commerciale ou juridique.

- L’accueil permet de rechercher et choisir directement une famille de console, sans demander d’abord sa marque. La grille présente trois colonnes sur grand écran, avec PS5, Switch 2 et Xbox Series en premier. Les variantes sont facultatives à l’étape 2 du formulaire ; conserver les anciens liens de modèles. Le champ accessoires et la section promotionnelle des familles ne sont plus affichés.
- Le formulaire suit console, version/panne puis compte client. Les suggestions de pannes et forfaits aident à décrire le problème ; le diagnostic de l’atelier confirme le prix. Le dépôt d’une demande n’encaisse aucun paiement. Une nouvelle demande commence **En attente d’envoi**.
- Le portail client présente la réparation et sa préparation d’envoi dans une vue partagée, sans filtres ni tris. La fiche imprimable comporte un talon à conserver et une partie à joindre au colis. Le suivi des étapes figure en haut, sous forme de frise. La destination doit être confirmée par le magasin avant envoi.
- Le backoffice conserve son thème Réparapid et les mêmes illustrations de consoles que la vitrine. Les demandes du site disposent d’une vue Liste et de transitions de réception, diagnostic, réparation, vérifications et restitution. Le Journal et l’inscription publique d’administrateurs ne sont plus proposés. Le compte principal dispose dans Réglages d’une gestion privée de son équipe : création, désactivation/réactivation et changement de mot de passe, avec réauthentification ; les comptes secondaires ne gèrent pas l’équipe ni la plateforme. Les fonctions historiques de pièces clients restent compatibles avec les données, sans les réintroduire dans le parcours Réparapid.
- En diagnostic, le magasin décrit une intervention réparable et son prix. Le client accepte ou refuse. Les frais de retour après refus sont saisis par le magasin pour chaque dossier et réglés par virement. Pour un appareil irréparable, l’atelier peut proposer un rachat pour pièces ou un retour. Le silence du client n’est jamais une acceptation.
- **Virements bancaires** est un véritable onglet. Les coordonnées enregistrées alimentent le diagnostic et sont figées dans les propositions publiées ; les instructions manuelles restent prioritaires. Le client voit le montant et un libellé propre au dossier pour le devis accepté ou les frais de retour, sans cumul automatique. Un règlement déjà enregistré ne doit pas être demandé à nouveau.
- Après réparation, le client choisit retrait en magasin ou expédition ; l’expédition d’une console réparée est incluse, sans frais supplémentaires. Ce choix n’efface pas les règles distinctes des retours après refus.
- Les e-mails suivent les événements du dossier pour le client et le magasin, avec activation par événement/destinataire et prévisualisation dans le backoffice. La clé Resend est configurée côté serveur OVH, dans la configuration privée. Un seul test expressément autorisé a obtenu HTTP 200 et le statut fournisseur **Delivered** le 4 décembre. L’expéditeur est encore celui de démonstration ; le domaine d’envoi n’est pas vérifié. Le routage privé vers la seule boîte de test demandée est conservé. Ne pas le lever ni envoyer d’autre e-mail réel sans instruction explicite.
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
| Pages de réparation et avis vérifiés | `src/repair-services-manifest.mjs`, `src/repair-services-content.ts`, `src/repair-services.tsx`, `src/public-reputation.tsx` |
| SEO et pages historiques | `src/repair-guides-manifest.mjs`, `src/legacy-site-manifest.mjs`, `scripts/generate-repair-guides.mjs`, `scripts/generate-geo-discovery.mjs` |
| Rendu public et identité de l’atelier | `src/public-home-document.tsx`, `src/site-identity.mjs` |
| Équipe du magasin | `src/workshop-administrators.tsx`, `server/staff-admins.mjs`, tables de sessions distinctes et migration additive PHP `StaffSchema.php` |
| SEO et marketing du backoffice | `src/marketing-dashboard.tsx`, `src/marketing-metrics.ts`, [spécification](spec/SPEC-seo-marketing.md) |
| Consentement et suivi public | `src/site-consent.js`, `src/site-privacy-policy.mjs`, `src/site-tracking.mjs` |
| En-têtes et fichiers publics | `server/response-security.mjs`, `server/public-assets.mjs` |

## Invariants techniques

Adapter Node et Worker ensemble quand un contrat serveur change, ainsi que la cible PHP lorsqu’elle implémente ce contrat ; maintenir les tests différentiels. Conserver l’isolation des ateliers, les projections limitées du portail, les contrôles de propriétaire, sessions, CSRF et sauvegardes atomiques avec révision. Ne pas exporter les notes ou objets de paiement internes vers le portail.

Distinguer coût courant/reçu, stock/pièce client, disponible/livré et zéro/valeur absente. Ne pas déplacer une règle métier dans l’interface pour contourner le domaine. Ne jamais réinitialiser une production pour une recette : les tests utilisent des bases temporaires et des données fictives. SQLite local, D1 locale et D1 distante sont indépendants.

Les secrets appartiennent à l’hébergement et aux fichiers locaux ignorés, jamais aux variables `VITE_*`, assets, journaux de tests ou documentation publique. La liste stricte de fichiers publics, les contrôles de chemins et de liens symboliques doivent rester en place. Corriger les sources, pas `dist/` ni `tests/.compiled/`.

## Consentement et statistiques

Le bootstrap est injecté en premier dans le head de l’accueil et des **150 pages statiques**, sans charger l’application administrative dans les articles. La régénération est idempotente : elle ne duplique pas le panneau.

**Tout refuser**, **Tout accepter** et **Personnaliser** sont disponibles dès la première visite publique. Les finalités GA4 et Clarity sont indépendantes et désactivées par défaut. Le bouton **Cookies** permet de modifier le choix ; sa durée est de 180 jours. Le retrait désactive les balises, demande l’effacement des cookies de mesure accessibles et recharge le document, sans toucher aux sessions.

Les identifiants publics `PUBLIC_GA4_ID` et `PUBLIC_CLARITY_ID` sont lus à la compilation avec `PUBLIC_SITE_ORIGIN`. Aucun secret d’API n’est nécessaire. Valeur absente : fournisseur inactif ; valeur invalide : build refusé. Ne jamais déployer d’identifiant fictif. Les valeurs réelles et preuves de configuration sont conservées dans le dossier privé de migration, fichier `analytics-projects-private.json`, exclu de Git. Les réinjecter dans l’environnement de chaque build de production : un build sans ces variables désactive les balises même si les comptes externes existent.

Le suivi est limité à une liste positive de pages publiques. Formulaire, comptes, backoffice, URL à paramètres libres et politique de cookies sont exclus. Les ancres des guides et collections sont déclarées par page dans `src/repair-guide-navigation.mjs`, partagé avec le rendu ; seules les ancres exactes réellement publiées sont admises, puis retirées de l’URL transmise. Un changement de périmètre recharge un document avant le rendu privé lorsque les fournisseurs sont configurés. GA4 reçoit des URL normalisées et refuse les fonctions publicitaires. Clarity utilise consentv2 et masque le contenu. Aucun script ou ping fournisseur avant accord.

**État des comptes au 4 décembre :** la propriété GA4 et le projet Clarity sont créés, après approbation des conditions par l’utilisateur, et leurs identifiants réels sont intégrés à la version publiée. Mesures améliorées du flux et détection automatique distincte de la balise Google désactivées, avec configuration fournisseur effectivement publiée, de même que les signaux Google et la publicité ; conservation des données utilisateur et événement à deux mois, réinitialisation de conservation et données géographiques précises désactivées. Clarity est réglé sur le masquage Strict. La recette réelle observe des scripts conformes aux choix, sans erreur console ; GA4 confirme des visites et `page_view` en temps réel ; la déduplication exacte après publication de la configuration fournisseur n’est pas démontrée. Aucun enregistrement Clarity n’était encore affiché : sa réception et ses cartes de chaleur ne sont pas déclarées validées. [Configuration et limites](docs/consentement-statistiques.md).

## SEO et migration OVH

Les chemins historiques sont inventoriés dans [le plan SEO](docs/seo/migration-reparapid.md). Conserver les pages canoniques et les redirections précises ; ne pas rediriger toutes les URL inconnues vers l’accueil. Les alias médias ne s’activent qu’une fois les fichiers effectivement servis et vérifiés sur la cible. `PUBLIC_SITE_ORIGIN` doit aligner canonical, sitemap et liens de la publication.

**Lot SEO/GEO publié et vérifié le 4 décembre :** le générateur pré-rend le véritable accueil en HTML visible sans JavaScript, avec ses coordonnées et liens publics. Les formulaires restent désactivés avant la prise en charge par JavaScript pour éviter un envoi natif de données personnelles dans l’URL ; téléphone et e-mail directs restent accessibles. L’identité `LocalBusiness`/`WebSite` est partagée avec les pages historiques et les articles, sans auteur fictif, avis agrégé ni modification factice des dates des guides. Le défaut d’origine est `https://reparapid.fr`. `llms.txt` contient 132 liens canoniques issus des catalogues, avec autorisation publique exacte et contrôle des secrets ; il reste un complément facultatif. Le rendu bureau/mobile avec et sans JavaScript et les ressources servies sont vérifiés. [Audit, sources et suivi](docs/seo/geo-seo-2026-12-04.md).

Le **4 décembre 2026**, le nouveau site remplace WordPress sur **https://reparapid.fr**, entièrement sur **l’offre OVH PRO existante**, avec PHP/MySQL, sans VPS ni nouvel abonnement. L’accueil répond 200 avec le HTML du paquet vérifié ; l’API publique répond 200, les accès privés anonymes 401 et `www` redirige en 308. Les DNS du domaine principal, de `www` et les MX n’ont pas changé ; seuls les A/AAAA du sous-domaine de recette avaient été ajoutés.

La source Cloudflare a été gelée avant l’export final. L’import MySQL transactionnel a préservé les comptes, profils scrypt, révisions, dossiers, préférences et historiques d’e-mails ; une comparaison exacte après import a précédé l’activation des écritures OVH. Les anciennes sessions et les leases ne sont pas repris. OVH est désormais la seule cible d’écriture. L’ancien Worker est désormais une redirection stateless vérifiée : GET/HEAD publics en 308 vers le domaine final, anciennes API en 410 `no-store`, sans accès à la D1 ni assets ou CRON actifs. Le binding et la base D1 restent conservés pour récupération.

Le paquet sépare `public/`, `app/` et `private/` ; la release active avec équipe, dashboard et deuxième passe SEO comprend **348 fichiers vérifiés**. La configuration privée a été reconduite avec seuls les chemins de release ajustés, sans changement de base de données, clé Resend ou routage de test. Le dossier principal imposé par OVH contient uniquement trois fichiers réguliers : `.htaccess`, `.ovhconfig` et un relais `index.php` vers le point d’entrée de la release hors de cette racine web. Aucun lien symbolique ne sert de racine. WordPress est conservé hors du chemin publié. **PHP 8.4.28/64 bits**, ses extensions et HTTPS sont vérifiés en CLI/FPM ; les sondes temporaires ont été supprimées.

Le mode privé `database.tlsMode=encrypted`, expressément autorisé pour cette offre, impose un chiffrement constaté avant toute requête métier, sans vérifier chaîne/nom du certificat. Aucun repli en clair ; `verify-full` reste le défaut des autres installations. Les **19 suites PHP et neuf contrôles TLS locaux** antérieurs restent datés dans [TESTS.md](TESTS.md). Le dernier audit HTTP anonyme vérifie les assets par taille/SHA-256 et en-têtes, les redirections permanentes, la confidentialité et la compression HTTP/2. Le conflit de `Content-Length` manuel est corrigé. Les contrôles de navigateur couvrent bureau/mobile, rendu sans JavaScript et consentement réel ; la recette SEO/GEO antérieure ne comprenait pas de connexion authentifiée ; la vérification publiée ci-dessous contrôle désormais le principal.

Les sauvegardes finales WordPress et D1 sont conservées en privé. L’archive finale WordPress a été prise sous maintenance, sans modification pendant la lecture : empreinte, CRC gzip jusqu’à EOF, chemins et fichiers requis vérifiés ; les liens symboliques n’ont pas été suivis. Elle remplace la copie initiale prise en activité comme référence de retour arrière. Ne jamais republier les archives, accès ou identifiants techniques.

Après toute nouvelle écriture OVH, un retour arrière exige de geler cette cible, sauvegarder et rapprocher ses nouvelles données ; **ne jamais réactiver aveuglément l’ancienne D1**. Le test Resend autorisé a confirmé le transport OVH, avec expéditeur de démonstration et destinataire privé unique ; cela n’autorise pas l’envoi à des clients arbitraires. Le domaine d’expédition reste à vérifier. Les balises Analytics et Clarity publiées respectent les choix observés en recette ; GA4 confirme la réception, les enregistrements Clarity restent à contrôler. [Procédure et retour arrière](docs/migration-ovh.md).

## Visibilité et avis Maxxi Games — deuxième passe du 4 décembre

Six pages de service par modèle complètent les hubs et les 120 guides : PS5, Switch 2, Xbox Series, PS4, Switch et Xbox One. Les symptômes, vérifications extérieures, sources constructeur et limites du diagnostic sont propres aux familles ; ne pas inventer d’offre de pièces détachées pour concurrencer un magasin d’électroménager homonyme. Le catalogue passe à **151 pages indexables**, avec **138 liens** dans `llms.txt`. Les dates des guides reflètent leur première publication Git : 24 le 13 octobre et 96 le 14 octobre 2026. Les suggestions respectent le modèle, le sujet et la séparation console/accessoire.

L’accueil diffère les interfaces privées, le portail, le formulaire et les mentions via imports dynamiques. `src/backoffice-entry.tsx` garde `AuthGate` autour de l’application ; `src/error-boundary.tsx` évite d’importer son graphe dans l’accueil. Préserver le rechargement de confidentialité avant l’ouverture d’une route privée. Mesures de fichiers : JavaScript initial gzip **242 771 → 123 479 octets**, CSS gzip **70 690 → 37 803**, sans revendication de Core Web Vitals mesurés.

La fiche de référence des avis est désormais **Maxxi Games** sur Google, **4,6/5 pour 427 avis**, vérifiée le 4 décembre. Les extraits et dates de visite proviennent de cette fiche ; la note concerne les ventes et réparations du magasin, pas seulement les dossiers Réparapid. Gamepedia et Magasin.tel republient Google et ne sont pas des notes indépendantes. Pas de fusion des fiches ni de `AggregateRating` auto-promotionnel. Aucun script tiers dans le composant d’avis. La propriété Search Console HTTPS a été validée par ajout d’un seul TXT Google en préservant les enregistrements existants ; le sitemap a été envoyé. Indexation et positions restent à observer. [Spécification](spec/SPEC-seo-visibility.md), [audit et sources](docs/seo/geo-seo-2026-12-04.md).

**Publication de cette deuxième passe : code `0008f81`, 348 fichiers vérifiés, 180 fichiers publics dont 151 HTML.** Les **873 tests (798 Node + 75 Worker)**, TypeScript, build final et audit des 151 pages sont verts. Les **961 GET** de recette valident 470 assets, 616 redirections, 20 accès privés/inconnus et cinq réponses HTTP/2 compressées. La connexion du principal, le DTO du dashboard actualisé et la révocation de la session de contrôle sont vérifiés. Une sauvegarde cohérente des 15 tables précède la bascule ; les 22 fichiers PHP sont identiques à la release précédente, aucune migration SQL ni réinitialisation de compte. Les secrets, la base et le routage de test sont conservés.

Le vrai logo est déclaré sur tous les documents publics sous **`/favicon.png`**, PNG carré 192 px ; l’ancien asset des e-mails reste disponible. Google affichait encore l’icône WordPress de son ancien index alors que le logo Réparapid était déjà servi. Après publication, la Search Console confirme **Indexation demandée** pour l’accueil ; cette confirmation n’impose aucun délai de renouvellement de l’icône ni de classement.

## Équipe et tableau SEO/marketing — publiés le 4 décembre

**Réglages → Administrateurs** permet au seul principal de créer, désactiver/réactiver et changer le mot de passe des membres du même magasin. Chaque mutation exige son mot de passe actuel ; sessions distinctes et révocation ciblée, aucun accès supplémentaire à la plateforme. L’inscription publique reste fermée. Les deux tables PHP ont été ajoutées après sauvegarde cohérente ; données et mot de passe principal préservés, aucune création réelle de membre pendant la recette. [Contrat](spec/SPEC-administrateurs-magasin.md).

**SEO & marketing** présente les demandes du formulaire sur 30/90 jours, leur évolution, les devis acceptés et les modèles demandés. Le snapshot non secret du build contient les compteurs publics et les deux balises ; la lecture authentifiée `/api/admin/marketing` est commune aux trois backends et refuse les autres ateliers. Analytics, Clarity et Search Console s’ouvrent chez les fournisseurs ; pas de trafic inventé, d’API fournisseur ou de script de suivi dans le backoffice. [Contrat](spec/SPEC-seo-marketing.md).

Publication du code `bd58b04` : **858 tests**, **25 suites PHP**, TypeScript/build et navigateur bureau/mobile validés, **329 fichiers** vérifiés, **930 GET** anonymes conformes, connexion du principal et déconnexion contrôlées. La configuration privée n’a changé que de chemins, avec même Resend et routage de test. L’ancienne release reste disponible, mais ne reconnaîtrait pas des membres créés après la bascule : contrôler ce cas avant tout retour. [Recette](TESTS.md).

## Vérification et publication

Utiliser la version Node indiquée dans `package.json`. Commandes de référence : `npm test` et `npm run build`. Développement : `npm run dev:server` puis `npm run dev` ; l’interface est sur le port 5173. Le panneau commun est ajouté au build final par le générateur.

Le 4 décembre, la suite Node/Worker complète, TypeScript et le build final ont réussi ; le paquet et la version servie ont été contrôlés. Les scénarios automatisés utilisent des fournisseurs simulés, complétés par la recette réelle de consentement et GA4 décrite dans [TESTS.md](TESTS.md). Les résultats précédents restent attachés à leur date ; la réception d’enregistrements Clarity et l’indexation Search Console restent à vérifier.

Pour une publication autorisée, utiliser la configuration locale dédiée selon les instructions AGENTS, préserver les données et secrets, contrôler la version et les assets servis. Ne jamais confondre le modèle de configuration public avec la configuration privée de production.
