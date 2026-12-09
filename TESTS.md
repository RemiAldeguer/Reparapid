# Validation de Reparapid

Copie indépendante créée le 12 octobre 2026. Les recettes de la vitrine RépaRapid et du parcours d’envoi ci-dessous décrivent la personnalisation de cette copie. Les recettes de La Clinique Rétro sont conservées dans une section historique distincte.

Validation initiale de l’import le **12 octobre 2026**, avec Node **24.19.0** : `npm ci`, compilation TypeScript/Vite et **434 tests réussis** (393 Node/domaine/API et 41 Cloudflare). Ce résultat décrit la copie avant le nouveau parcours public. Les tests API utilisent des serveurs temporaires et l’accès aux sockets locaux.

Documentation mise à jour le **6 décembre 2026**. Les résultats ci-dessous restent rattachés à leur date de vérification. Pour la reprise détaillée, lire [CONTEXTE_PROJET.md](CONTEXTE_PROJET.md).

## Fiche Google, code postal et relances, 9 décembre 2026

Les données structurées désignent désormais la fiche Google de RépaRapid (cid `1748739119809606083`) et non plus celle de Maxxi Games, devenue organisation parente : un homonyme sans lien, « Réparapid' » (électroménager, Maine-et-Loire), apparaissait pour la recherche « reparapid ». Le formulaire demande adresse, code postal et ville séparément ; un code postal d’Île-de-France recommande le dépôt en boutique, y compris dans l’espace client. Relance par e-mail entre 3 et 7 jours puis entre 7 et 11 jours tant que l’appareil n’est pas reçu, annulée à l’envoi s’il est arrivé ; passage au plus une fois par heure après une réponse HTTP (aucun CRON OVH). Publication de `dda61d9` : **921 tests** (844 Node et 77 Worker), **27/27 suites PHP/OVH** sur MySQL local jetable, TypeScript et build. **402 fichiers vérifiés**, **3 fichiers PHP modifiés** (Application, Notifications, NotificationEmail ; contrôle syntaxique PHP 8.4 sur le serveur), 19 identiques, sauvegarde cohérente des 15 tables, **36 GET HTTPS** sans échec. Premier passage constaté en production : une relance programmée et envoyée.

## Page Maxxi Games refaite et ajoutée au menu, 9 décembre 2026

`/maxxi-games/` reprend l’en-tête et le pied de page du site (menu Tutoriels, Maxxi Games, Contact, Mon compte), avec une mise en page dédiée : devanture, bande d’accès, avis Google du magasin, atelier. « Maxxi Games » rejoint le menu de toutes les pages. Publication de `0f836a4` : **917 tests** (840 Node et 77 Worker), TypeScript et build. **401 fichiers vérifiés**, les **22 fichiers PHP identiques à l’octet près**, sauvegarde cohérente des 15 tables, aucune écriture en base, **35 GET HTTPS** sans échec. Chrome affiche la page et le menu sur reparapid.fr sans erreur console.

## Avis RépaRapid, page Maxxi Games et dépôt de l’appareil, 9 décembre 2026

L’accueil présente la fiche Google de RépaRapid (4,9/5, 93 avis, relevés le 8 décembre 2026) ; les avis du magasin passent sur la nouvelle page `/maxxi-games/`. Après une demande, l’espace client et l’e-mail de création proposent deux options : dépôt en boutique ou envoi par colis. Publication de `6f2ddf2` : **917 tests** (840 Node et 77 Worker), TypeScript, build de production et parité Node/PHP des e-mails et du domaine (PHP 8.4). **401 fichiers vérifiés** ; seuls `NotificationEmail.php` et `Notifications.php` changent parmi les 22 PHP, empreintes contrôlées avant l’envoi et sur le serveur, syntaxe vérifiée par le PHP d’OVH. Sauvegarde cohérente des 15 tables, aucune écriture en base, **35 GET HTTPS** sans échec. Chrome affiche les avis RépaRapid sur reparapid.fr sans erreur console ; la page Maxxi Games et le nouveau panneau de l’espace client sont servis.

## Vidéo plus dynamique et crédit du site, 8 décembre 2026

Voix plus rapide, sans pause insérée au milieu des mots (le « dis… tance » à 5 s disparaît) ; la vidéo passe à 43 s. Le pied de page public ajoute « Site créé par Rémi Aldeguer » (accueil, tutoriels, anciennes pages : 201 fichiers). Publication de `ff895a8` : la suite repasse **915 tests** (838 Node et 77 Worker) et TypeScript. **400 fichiers vérifiés**, les **22 fichiers PHP identiques à l’octet près**, sauvegarde cohérente des 15 tables, aucune écriture en base, puis **34 GET HTTPS** sans échec. Chrome lit la vidéo (42,8 s) sur reparapid.fr sans erreur console ; le crédit s’affiche sur l’accueil, `/guides/` et `/reparation-console-envoi-postal/`.

## Nouvelle version de la vidéo de l’accueil, 8 décembre 2026

Voix refaite (prises notées à la transcription, sans blanc après les numéros d’étape), musique originale, mise en page des étapes retouchée ; la vidéo passe à 47 s. Seuls la vidéo, son affiche, ses sous-titres, la légende et les crédits changent (`e579f4c`). La suite complète repasse **915 tests** (838 Node et 77 Worker), TypeScript et le build de production passent. La release compte **400 fichiers vérifiés** ; les **22 fichiers PHP restent identiques à l’octet près**, contrôle exigé avant l’envoi et sur le serveur. Sauvegarde cohérente des 15 tables, aucune écriture en base, puis **34 GET HTTPS** sans échec. Chrome lit la nouvelle vidéo (47,4 s) sur reparapid.fr, sans erreur console.

## Vidéo de l’accueil, 8 décembre 2026

La suite complète passe **915 tests** (838 Node et 77 Worker), dont les nouveaux contrôles des plages d’octets et de `media-src`. 19 vérifications PHP 8.4 couvrent les réponses 200/206/416, le type des sous-titres et la CSP. TypeScript et le build de production passent. Chrome lit la vidéo en local puis sur reparapid.fr (réponses 206, aucune erreur console) ; l’affiche et la page restent sans débordement à 375 px. La release `bdf64ef` compte **400 fichiers vérifiés**, précédée d’une sauvegarde cohérente des 15 tables ; les **34 GET HTTPS** vérifient pages, bundles, vidéo, affiche, sous-titres et une plage `0-1023`.

## Envoi postal et GEO, 6 décembre 2026

La suite complète passe **913 tests** (836 Node et 77 Worker). Après le dernier ajustement de l’accroche mobile, les 50 tests ciblés, TypeScript et le build de production repassent. Le test du paquet OVH vérifie la nouvelle page, son type de contenu, ses redirections canoniques et les compteurs marketing.

L’audit du build final couvre **200 pages HTML indexables**, **229 fichiers publics** et **187 liens dans `llms.txt`**. Il vérifie les URL, liens internes, données structurées et dates éditoriales. Chrome valide le bandeau et les pages à 320, 390, 768, 1024 et 1440 px, ainsi que l’accès sans JavaScript. Le lien depuis la page PS5 ouvre « Version et panne » avec le modèle présélectionné. Les navigations de recette se limitent à des lectures.

La version OVH `4ef83cf` est publiée. Les **397 fichiers** de la release et la sauvegarde cohérente des 15 tables sont vérifiés avant activation. Les 22 fichiers PHP et le catalogue métier sont identiques à la version précédente. Les **30 GET HTTPS** vérifient les empreintes des pages, des ressources d’indexation et des bundles servis. Les variantes de l’URL d’envoi redirigent en 308 vers le chemin canonique. La recette Chrome est rejouée sur reparapid.fr aux cinq largeurs et sans JavaScript. Le bouton de la page d’envoi ouvre le choix de la console, et celui de la page PS5 ouvre directement « Version et panne ».

## Illustrations des téléphones, 5 décembre 2026

Le code `f34838c` passe les 76 tests ciblés. Le test ajouté exerce `ShopConsoleArt` sur les six entrées de l’accueil puis les 45 références exactes et le téléphone libre. Il compare les éléments graphiques en ignorant les libellés, les classes et la numérotation des identifiants SVG. L’ancienne version donnait le même dessin aux familles Xiaomi et Samsung.

La recette locale dans Chrome couvre 320, 390, 768 et 1280 px. Les vignettes tiennent dans leurs cartes. Le choix de Samsung au clavier ouvre la sélection du modèle exact initialement vide. Les S25, S25 Ultra, Z Flip6 et Z Fold6 ont des aperçus distincts dans le récapitulatif. Après retour au formulaire complet, les 46 rendus des cartes sont différents à l’affichage. La base fictive et les serveurs de recette ont été arrêtés et nettoyés.

TypeScript, le build et l’audit des 199 pages passent. Les 396 fichiers de la release OVH ont été vérifiés. Les 68 contrôles HTTPS confirment les empreintes de l’accueil, de 50 pages des guides contenant des vignettes smartphone et des 17 fichiers JavaScript et CSS. La recette Chrome aux quatre largeurs et le contrôle des 46 dessins distincts passent également sur le domaine public.

## Pictogrammes du sélecteur et des accessoires, 5 décembre 2026

Le code `c1e4638` passe les 75 tests ciblés d’apparence, d’accueil, de navigation téléphone, de chargement et de confidentialité. Dans Chrome, le sélecteur a été vérifié à 320, 390, 768 et 1280 px dans la page réelle. Les onze vignettes d’accessoires ont des rendus distincts, tiennent dans leur carte et conservent leurs références SVG. Les libellés des trois catégories sont entièrement visibles. La touche Entrée sur Joy-Con 2 ouvre le bon modèle à la deuxième étape. « Modifier le modèle » permet de revenir au choix parmi les onze accessoires. La recette locale a utilisé une base fictive temporaire.

TypeScript, le build et l’audit des 199 pages passent. La publication sur OVH a été vérifiée sur les 396 fichiers du paquet. Vingt GET HTTPS avec curl valident les empreintes et les types de l’accueil, de deux guides et des bundles servis, licences comprises. La première tentative avec urllib local a échoué avant la réponse HTTP. La recette de l’accueil et du formulaire a ensuite été rejouée sur reparapid.fr aux quatre largeurs, avec onze accessoires, six familles de téléphones et aucune erreur JavaScript.

## Familles de téléphones et illustrations — 5 décembre 2026

**Publié sur OVH, code `3f8ac31`.** Le sélecteur d’accueil présente six familles et ouvre le choix du modèle exact à l’étape 2, sans présélection. **75 tests ciblés** passent : sept scénarios de familles/routes, accueil pré-rendu, chargement, apparence, consentement et secrets publics. Les tests de familles ont été reproduits rouges avant leur implémentation et sont ajoutés à `npm test`. Les anciens résultats globaux et PHP ci-dessous restent datés ; ce changement ne touche aucun contrat serveur.

Recette locale fictive à **1280 et 320 px** : six choix généraux, modèle exact et modèle personnalisé obligatoires, création iPhone 16 après choix de famille, suivi en attente d’envoi, déconnexion et remise à zéro au changement de catégorie. Miniatures des nouvelles manettes et Joy-Con contenues, sans débordement horizontal ni erreur console ; choix clavier vérifié. Les 11 rendus accessoires en SSR possèdent 66 IDs SVG uniques et des références résolues, avec attributs accessibles préservés. Le dessin des téléphones est inchangé. Les contours centraux des manettes ont été corrigés après prévisualisation pour contenir leurs commandes ; un premier build a été interrompu volontairement avant la correction. TypeScript et build final réussissent (Vite : 1 min 28 s). L’audit des 199 pages / 228 fichiers publics est vert, avec 199 URL de sitemap, 168 guides et 186 liens `llms.txt`. Les balises réelles GA4/Clarity sont reconduites.

Le transport d’e-mail est désactivé ; serveurs temporaires arrêtés, base supprimée, client déconnecté, onglet fermé et viewport rétabli. Aucun compte réel, envoi ni changement de données en production pendant la recette.

La publication vérifie **396 fichiers**, avec les **22 PHP/gabarits et le catalogue d’admission identiques** à la release précédente. Sauvegarde cohérente des 15 tables, configuration privée reconduite avec seuls les chemins ajustés, sans migration ni modification de données par la bascule. **1 105 GET verts** : 566 assets par empreinte/taille/MIME/en-têtes, 712 redirections, 20 contrôles privés/inconnus et cinq réponses HTTP/2 compressées. Le navigateur publié confirme les six familles et le sélecteur exact sans présélection, le rechargement de confidentialité avant formulaire et les nouveaux accessoires, sans erreur console. Aucun e-mail ni demande réelle créé. Preuves privées : `phone-groups-*` et `seo2-phone-groups-final-seo-proof-private.json`.

## Catégories d’appareils et guides récents — 5 décembre 2026

**Publié et vérifié sur OVH, code `d8767ef`.** Le lot décrit dans [SPEC-categories-appareils.md](spec/SPEC-categories-appareils.md) ajoute les catégories Console/Téléphone/Accessoire à l’accueil et au formulaire effectif. Console reste le défaut, avec PS5, Switch 2, Xbox Series puis Switch en premier ; les catalogues comportent 46 choix téléphone et 11 choix accessoire, choix « Autre » compris, avec DualSense en tête des accessoires. Les images sont partagées avec le récapitulatif et les affichages existants. La catégorie est dérivée du modèle ; aucun nouveau champ API ni schéma de stockage n’est introduit.

La suite globale `npm test` passe **903 tests (826 Node et 77 Worker)**. Le correctif final des illustrations passe ensuite **15/15 tests d’apparence**, avec la régression iPhone/DualSense reproduite en rouge avant correction. TypeScript et le build final sont verts. L’audit statique vérifie **199 pages indexables, 228 fichiers publics, 199 URL de sitemap et 186 liens `llms.txt`**, sans problème détecté ; les identifiants réels GA4/Clarity sont conservés.

La recette navigateur sur données fictives à **1280 et 320 px** vérifie les trois catégories, la recherche, la réinitialisation au changement de catégorie, le choix « Autre » obligatoire, le clic direct et la confirmation clavier. Deux demandes iPhone 16/DualSense atteignent le suivi en attente d’envoi, sans prix ni paiement, avec la bonne illustration. Recherche dans les 168 guides et date/canonical d’un nouvel article contrôlées ; aucun débordement horizontal ni erreur console. Client déconnecté, viewport rétabli, onglet fermé, serveur et base temporaires nettoyés ; fournisseur d’e-mail désactivé.

### Domaine, API et parité PHP

**26 tests ciblés du domaine**, **36 tests API Node/Worker** et **23 tests différentiels PHP** réussissent. Les nouveaux cas API traversent inscription puis création authentifiée pour un téléphone choisi, un accessoire choisi et leurs deux modèles personnalisés. Ils vérifient modèle enregistré, fiche imprimable, projection client et répétition idempotente, avec statut `attente-envoi`, coût d’intervention et total inconnus, sans paiement, devis ou forfait automatique. Les pannes incompatibles avec la catégorie et le champ client `deviceType` sont refusés sans écriture de dossier, compte ou session. Les créations et refus équivalents sont comparés entre PHP et le domaine canonique.

La recette complète PHP/MySQL termine **26/26 suites**, aucune ignorée, sur une instance locale neuve et des données fictives. Elle couvre notamment la parité, le paquet public, l’entrée HTTP avec vrai PDO, les notifications simulées, les administrateurs, les transactions et l’isolation. Le serveur dédié est arrêté et son datadir supprimé ; l’absence du répertoire est vérifiée. Aucune production, identité réelle ni livraison d’e-mail réelle n’est utilisée par cette recette.

### Guides et compteurs éditoriaux

**48 guides distincts** complètent les 120 anciens, pour **168 guides** : 16 Sony, 16 Nintendo, 16 Xbox/Steam Deck. Les nouveaux articles ont étapes, exemples, FAQ, limites et sources propres à leur diagnostic. La date du nouveau lot est **2026-12-05** ; les 24 dates du 13 octobre et les 96 du 14 octobre restent préservées. Les compteurs vérifiés du lot sont **199 pages HTML indexables** et **186 liens canoniques dans `llms.txt`**. Le test d’assemblage OVH vérifie désormais **216 fichiers publics pour sa fixture** ; ce nombre est distinct des 228 fichiers publics vérifiés du build complet.

### Incidents de recette et limites des preuves

Le premier lancement API Node est refusé par le bac à sable pour l’écoute sur localhost (`EPERM`) ; sa reprise avec les permissions locales adaptées est verte. Le premier passage PHP échoue pendant la préparation du serveur HTTP fictif, puis son lanceur temporaire reste en attente lors de l’arrêt SIGTERM. Une copie de diagnostic confirme les statuts attendus ; un wrapper local isolé avec arrêt borné permet la reprise, sans modifier les assertions du test HTTP. Les serveurs et données temporaires de chaque tentative sont nettoyés.

La reprise révèle ensuite l’ancien compteur figé du paquet de test, **168 au lieu de 216**, écart correspondant exactement aux 48 nouveaux guides. Seul cet attendu est actualisé ; aucune garde fonctionnelle n’est supprimée ou affaiblie. La dernière exécution complète des 26 suites réussit après cette correction.

La release publiée compte **396 fichiers vérifiés**, avec une seule évolution PHP (`Intakes.php`) parmi 22 fichiers PHP/gabarits et 21 autres strictement identiques. Sauvegarde cohérente des **15 tables**, bascule atomique, configuration privée reconduite avec seuls les chemins ajustés ; aucun schéma, compte ou dossier modifié par la publication. Les **1 105 GET** réussissent sans reprise : **566 assets**, **712 redirections**, **20 accès privés/inconnus** et **5 réponses HTTP/2 compressées**. Le navigateur en ligne confirme les 46 choix téléphone, les 11 accessoires avec DualSense en tête et la Switch après Xbox Series ; aucune demande réelle ni nouvel e-mail de test. Preuves privées : `devices-*` et audit `seo2-devices-final-seo-proof-private.json`.

## Horaires Maxxi Games — 4 décembre 2026

Correction de contenu demandée par l’utilisateur : ouverture **7 jours sur 7, 10 h–20 h**, dans les deux mentions visibles de l’accueil et les données structurées `LocalBusiness` partagées. Les assertions existantes sont adaptées aux sept jours ; **10 tests ciblés** d’accueil/identités/pages historiques réussissent. Aucune règle métier ou API modifiée. TypeScript et build isolé de 147 modules réussissent (Vite : 1 min 28 s). Audit des 151 pages publiques et de leurs 151 entités atelier : sept jours, 10:00–20:00 ; les deux mentions visibles sont présentes. Le code `c82d1bf` est publié sur OVH, 348 fichiers vérifiés, 22 fichiers PHP strictement identiques, même configuration privée hors chemins de release, sauvegarde cohérente des 15 tables. Les 961 GET de publication passent sans erreur : 470 assets, 616 redirections, 20 accès privés/inconnus et cinq réponses HTTP/2 compressées. Aucun changement de données, de compte ou de routage e-mail.

## Séparation des e-mails clients et magasin — 4 décembre 2026

**891 tests (814 Node/domaine/API et 77 Worker)** réussissent sans échec ni test ignoré. Les tests reproduits rouges puis verts couvrent le CSV magasin strict, les deux audiences, le client legacy, les priorités du mode test, les adresses effectives du DTO, la confidentialité et l’isolation. Le nom importé du magasin principal est corrigé lors de la projection et du rendu V2/legacy, sans toucher les noms personnalisés/ateliers distincts ou les données persistées. Les 22 premiers échecs API venaient de l’interdiction d’écouter sur localhost dans le bac à sable ; la suite complète avec les permissions adaptées est verte, sans affaiblissement des assertions.

La recette PHP/MySQL complète passe **26/26 suites**, aucune ignorée, avec matrice différentielle Node/PHP et données fictives. Serveur dédié arrêté et datadir temporaire supprimé. TypeScript et build isolé de 147 modules réussissent (Vite : 1 min 29 s). Audit des 151 pages / 180 fichiers publics : aucun problème, 151 URL de sitemap et 138 liens `llms.txt` préservés.

Recette CUA locale : bandeau **Destinataires séparés**, client sans copie magasin, deux boîtes magasin fictives, absence de mode test et mise en page lisible à **1280 et 320 px**, largeur de défilement identique au viewport et aucun message console d’erreur/alerte. Déconnexion, fermeture de l’onglet, restauration du viewport, arrêt du serveur et suppression de la base confirmés. Le transport extérieur est explicitement refusé ; aucun e-mail réel demandé. `npm audit` sur le lockfile constate zéro vulnérabilité connue. La publication OVH du code `e0b0407` vérifie 348 fichiers et préserve 21 fichiers PHP sur 22. Après gel de l’ancienne release, deux observations de file vide et drainage, une sauvegarde cohérente des 15 tables précède la bascule atomique. Aucun schéma, dossier ou identifiant modifié. Le DTO en ligne confirme mode test absent, trois destinataires magasin exacts, contact métier valide et service actif/configuré ; les trois comptes administrateurs et la révocation de chaque session sont vérifiés. Les clients sont routés vers leur seul contact, sans nouvel e-mail de test demandé. L’ancienne release reste gelée pour empêcher son consommateur de test de repartir ; aucun CRON n’est ajouté.

La recette HTTP de cette publication effectue **961 GET puis trois reprises ciblées** : 470 assets finalement conformes par taille/empreinte/MIME/en-têtes, 616 redirections exactes, 20 contrôles privés/inconnus et cinq réponses HTTP/2 compressées. Trois connexions vers des médias historiques ont expiré dans le premier passage ; leurs seules reprises réussissent en 200 avec les empreintes attendues. Aucune autre erreur et aucun contrôle relancé sur un résultat déjà valide.

## Notifications de test à plusieurs destinataires — 4 décembre 2026

**881 tests (805 Node/domaine/API et 76 Worker)** réussissent sans échec ni test ignoré. La recette PHP/MySQL complète passe **26/26 suites**, avec données fictives et un serveur temporaire arrêté/supprimé après exécution. TypeScript et build isolé de 147 modules réussissent ; Vite termine en 1 min 35 s. Les contrôles RED puis GREEN couvrent la liste CSV, normalisation/doublons/limites, conflits et types invalides, refus sans claim ni appel fournisseur, livraison simulée des deux audiences uniquement aux deux boîtes, absence de CC/BCC/client ajouté, isolation des ateliers et confidentialité des DTO. Le scalaire historique et les gardes de pause/propriété/préférences/CAS/retry restent couverts. Les adresses de la recette sont fictives et aucun fournisseur réel n’est appelé par ces tests.

La recette CUA locale utilise une base temporaire et un transport extérieur explicitement refusé. Le bandeau affiche les deux destinataires fictifs à 1280 et 320 px ; capture mobile réellement lisible, aucun débordement horizontal ou message console d’erreur/alerte. Déconnexion confirmée, onglet fermé et viewport réinitialisé. Le serveur et la base temporaires sont arrêtés et supprimés. Le contrôle automatisé de la liste conserve l’historique des destinataires métier, sans affirmer leur réception.

Après autorisation explicite, trois enregistrements Resend ont été ajoutés dans OVH (un TXT DKIM et deux CNAME) : 26 → 29 entrées, MX existants conservés et réponses autoritaires DNS conformes. Resend affiche réellement **verified**, expédition prête en Irlande et TLS **Enforced** sauvegardé. Le test réel unique autorisé de ce lot, sans identifiant ni donnée client, a obtenu HTTP 200 puis **Delivered pour ses deux destinataires**, observé dans Resend. Il ne valide pas la livraison vers une troisième boîte ajoutée ensuite à la configuration.

Publication du code `9f31abd` : **348 fichiers vérifiés**, 180 fichiers publics dont 151 HTML, 139 médias historiques, 470 assets et 616 redirections attendues. Les **961 GET** de recette réussissent : empreinte/taille/MIME/en-têtes des 470 assets, 616 redirections 308 exactes, 20 chemins privés/inconnus et cinq réponses HTTP/2 compressées. Une sauvegarde cohérente des 15 tables précède la bascule. Seul `Notifications.php` change parmi les 22 fichiers PHP ; aucune migration SQL ni réinitialisation de compte. Les contrôles privés des helpers et de retour arrière utilisent des configurations et fichiers fictifs.

Deux comptes administrateurs secondaires ont été créés et vérifiés via l’API, après autorisation d’archiver uniquement l’identifiant d’un ancien accès client désactivé qui réservait la deuxième adresse. Avant-image privée conservée ; les autres champs d’accès et le contenu/révision de l’atelier sont inchangés. La vérification finale des trois comptes confirme leurs rôles, la gestion d’équipe réservée au principal, le dashboard et la révocation de chaque session de contrôle. Aucun dossier modifié, mot de passe réinitialisé ou e-mail envoyé par cette vérification. Le brouillon Gmail contient les deux accès dédiés et reste non envoyé ; aucun identifiant dans les preuves publiques.

L’interface OVH confirme une liste de tâches CRON vide. Le traitement courant reste celui exécuté après réponse HTTP ; aucune reprise planifiée des tentatives différées n’est déclarée configurée.

Ajout final de la troisième boîte : tests fictifs du helper, revue indépendante, sauvegarde privée hors release active, permissions 600 et contrôle de concurrence réussis. Une seule valeur CSV modifiée, autres octets/champs inchangés. La lecture HTTPS authentifiée confirme service configuré/actif, expéditeur vérifié, trois destinataires exacts et compatibilité du premier destinataire scalaire dans le DTO ; session révoquée. Aucun dossier modifié, message demandé ni traitement rejoué. `npm audit` sur le lockfile constate **zéro vulnérabilité connue**. Cet ajout de configuration ne demande ni reconstruction ni migration SQL ; la réception réelle par la troisième boîte n’a pas été testée.

## Visibilité SEO/GEO et avis Maxxi Games — deuxième passe du 4 décembre 2026

La suite complète passe **873 tests (798 Node/domaine/API et 75 Worker)**, sans échec ni test ignoré. TypeScript et le build isolé réussissent. Les nouveaux contrôles couvrent les six pages de service, les dates réelles des guides, les suggestions de lectures, les avis sourcés et le graphe réel de chargement initial. Deux régressions de suggestions (disque optique/stockage et console/accessoire) ont été reproduites puis corrigées. Le test natif d’assemblage PHP vérifie aussi les chemins canoniques, formes sans slash et alias `index.html` des nouveaux services. Les 25 suites PHP complètes restent celles de la publication précédente ; le code PHP de cette passe est inchangé.

Le build compte **151 pages HTML indexables** et **138 liens canoniques** dans `llms.txt`. Le JavaScript initial de l’accueil passe de **841 607 à 396 547 octets**, soit **242 771 à 123 479 gzip** ; le CSS passe de **390 600 à 192 012**, soit **70 690 à 37 803 gzip**. La mesure suit le graphe réel des imports statiques, consentement compris, dans les deux builds comparables. Elle ne constitue pas un relevé de Core Web Vitals ou de classement.

La recette CUA locale utilise une base et des identités fictives : accueil et avis sur ordinateur et à 320 px, page de service lisible, CTA PS5 vers le formulaire différé avec le bon modèle, connexion du portail, connexion magasin, navigation au dashboard SEO depuis le menu mobile et déconnexion effective. Aucun débordement horizontal ni erreur/alerte console observé. Après refus du consentement, aucune balise fournisseur chargée. Serveur/base temporaires arrêtés, onglet fermé et viewport réinitialisé.

La fiche Google Maxxi Games est vérifiée directement : **4,6/5 pour 427 avis**, dont les trois extraits de techniciens effectivement affichés. Gamepedia et Magasin.tel sont présentés comme reprises Google. La propriété Search Console HTTPS est validée et le sitemap envoyé dans le compte autorisé, sans retirer le sitemap historique ni modifier les DNS du site ou de la messagerie. Aucun nouveau classement ou indexation des pages n’est revendiqué. La publication est vérifiée ci-dessous. Le favicon carré de 192 px reprend le vrai logo ; 36 contrôles des fichiers publics et le test natif d’assemblage PHP passent après cet ajout.

## Publication de la deuxième passe et favicon — 4 décembre 2026

Le code **`0008f81`** est actif sur `https://reparapid.fr/`. Build final : **180 fichiers publics, dont 151 HTML**, Vite en 2 min 17 s ; paquet OVH de **348 fichiers** et 139 médias historiques préservés. L’audit local couvre les 151 pages atteignables depuis l’accueil, les 151 URL du sitemap, 157 identités et 580 références JSON-LD résolues, ainsi que les 138 liens de `llms.txt`. Titres et descriptions uniques, canonical, H1, liens et fragments conformes. Trois anomalies injectées dans une copie temporaire ont bien été détectées par le contrôleur.

Une sauvegarde cohérente et en lecture seule des **15 tables**, stockée hors du Web, est vérifiée avant la bascule atomique. Les **22 fichiers PHP sont identiques** à la release précédente ; aucune migration, restauration, création de compte ou mutation de dossier. La configuration privée diffère seulement par ses chemins : base, clé d’envoi et routage exclusif de test préservés. Le contrôle authentifié confirme le mot de passe existant du principal, sa capacité équipe et le DTO SEO actualisé ; déconnexion puis 401 de la session de contrôle vérifiés. Aucun e-mail réel envoyé.

L’audit anonyme termine **961 GET** avec au plus quatre requêtes simultanées : **470/470 assets** par taille/SHA-256, MIME, HSTS et `nosniff` ; **616/616 redirections 308** à destination exacte ; **20/20 accès privés/inconnus** ; **5/5 réponses HTTP/2 compressées**. Aucun échec de transport, cookie envoyé ou corps privé conservé. Les empreintes des fichiers initiaux JS/CSS du paquet final sont identiques à celles du build mesuré ci-dessus.

La recette CUA de production constate le titre actualisé, les avis Maxxi Games, les six liens de services et la navigation effective vers la page PS5 ; aucun débordement à 1280 px ou erreur/alerte console. Le DOM déclare exactement le PNG192 `https://reparapid.fr/favicon.png`, dont les octets sont contrôlés par l’audit HTTP ; aucun PHP modifié pour ce favicon. L’ancienne icône WordPress observée dans la capture utilisateur n’est plus l’asset déclaré par le site. Search Console confirme **Indexation demandée** pour l’accueil après publication. Cela ne démontre ni l’actualisation immédiate du résultat Google ni l’indexation des six nouvelles pages. Le sitemap reste soumis, l’onglet Search Console est conservé et les onglets de recette fermés.

## Administrateurs du magasin — 4 décembre 2026

La gestion privée des comptes supplémentaires est implémentée dans les trois backends, avec sessions distinctes du principal, réauthentification, révocation ciblée et contrôles atomiques. La première recette complète passe **845 tests (770 Node + 75 Worker)** et **24 suites PHP/MySQL**, sans échec ni test ignoré. Les cas couvrent notamment les collisions d’adresses, la limite de comptes, les gardes concurrentes après hachage/réception du corps, les sessions révoquées, la séparation entre principal/membre et entre ateliers. Les fixtures historiques de notifications déclarent désormais le schéma utilisé ; aucune assertion n’est retirée pour obtenir ce résultat.

La migration PHP est testée en lecture seule, application additive, reprise partielle, idempotence et refus d’un schéma divergent. Les hachages et sessions historiques restent inchangés. L’export/import D1 version 2 préserve les membres sans leurs sessions, accepte les anciens instantanés et rejette les incohérences avec rollback. L’ancien transfert SQLite vers D1 refuse les bases contenant des membres pour éviter leur perte.

Recette CUA locale sur données fictives : principal protégé et liste d’équipe, création affichée sans saisie de nouvel accès, désactivation puis réactivation d’un membre avec confirmation du principal, champs secrets effacés après réponse, panneau absent chez le membre, accès à son propre compte conservé. À 1280 et 390 px, les dialogues restent lisibles et le document ne déborde pas ; aucune erreur console ni balise tierce. Déconnexion finale et fermeture de l’onglet de recette vérifiées. Aucun membre réel créé en production.

## Dashboard SEO & marketing — 4 décembre 2026

La suite complète finale passe **858 tests (783 Node/domaine/API + 75 Worker)** et **25 suites PHP/MySQL**, sans échec ni test ignoré. Les ajouts vérifient les cohortes de demandes sur 30/90 jours, les bornes UTC, les dossiers manuels exclus, les dates invalides/futures, les modèles manquants et la distinction entre zéro et absence de dénominateur. Les rendus différencient les demandes réelles, la couverture du catalogue et les rapports externes, sans client réel, script tiers, iframe ou trafic simulé.

Les API des trois serveurs autorisent le principal et les membres root, refusent les clients/anonymes et autres ateliers avant lecture, n’acceptent aucune mutation ou paramètre de recherche, et ne prolongent pas l’inactivité sur ce GET. Le snapshot reprend les identifiants publics du même environnement que les balises, les compteurs des catalogues et les liens canoniques ; champs étrangers, incohérences, document manquant/trop grand et origines divergentes sont refusés. Une preuve croisée lit via PHP le JSON d’un vrai paquet généré par JavaScript et contrôlé par son manifeste SHA-256. L’exception HTTP reste limitée à la recette locale explicite ; les origines HTTPS de production restent comparées strictement.

La relecture indépendante de ces deux évolutions n’identifie aucun blocage restant. Les tests emploient uniquement des bases temporaires et des identités fictives ; le serveur MySQL de recette et ses données sont nettoyés. Aucun fournisseur Analytics/Clarity/Resend réel n’est appelé par ces tests. La présence d’une balise dans un build ne démontre ni sa réception ni l’indexation Google.

## Publication des administrateurs et du dashboard — 4 décembre 2026

Le code `bd58b04` est publié sur OVH, avec **329 fichiers** conformes au paquet. TypeScript, contrôle des sources publiques et build isolé réussissent : **141 modules**, **161 fichiers publics, dont 145 HTML**, les deux identifiants réels de balises et le snapshot technique attendus. Deux premières compilations ont été coupées par l’échéance opérationnelle de 120 secondes ; le pipeline complet réussit ensuite avec une échéance adaptée, dont Vite en 115 secondes. Aucun correctif source ni contrôle retiré pour cette reprise. Le warning de taille du bundle applicatif est conservé.

La sauvegarde préalable des 13 tables est cohérente, en lecture seule et stockée hors du Web. La migration crée uniquement les deux tables d’administrateurs ; la vérification des empreintes historiques confirme leur conservation. La bascule atomique reprend la configuration avec seulement les deux chemins de release ajustés. Même base, mot de passe principal, clé d’envoi et routage exclusif de test ; aucune modification des DNS ni déploiement du Worker historique.

La recette CUA du dashboard utilise uniquement des dossiers fictifs : passage de 30 à 90 jours avec mise à jour des compteurs et du graphique, bilan SEO et outils visibles, rendu à **1280, 390 et 320 px**, aucune largeur dépassant le document, aucune erreur/alerte console, iframe ou balise tierce. La vue privée est effacée à la déconnexion ; onglet fermé, viewport réinitialisé et serveur/base temporaires arrêtés. Une incohérence d’état dans la première fixture de démonstration a été corrigée en accord avec le domaine avant la recette ; aucune règle applicative n’a été assouplie.

Sur le domaine réel, une session de vérification du principal confirme le mot de passe existant, la capacité de gestion de l’équipe, une liste contenant uniquement le principal et le DTO SEO avec les bons volumes et balises. Déconnexion puis refus 401 de cette session vérifiés. Aucun membre ou dossier fictif n’est créé en production ; aucun e-mail réel n’est envoyé pour cette recette.

L’audit anonyme final exécute **930 GET** (au plus quatre simultanés) : **445/445 assets** conformes par taille/SHA-256 et en-têtes, **604/604 redirections 308** à destination exacte, **20/20 contrôles privés/inconnus**, **5/5 réponses HTTP/2 compressées** conformes. Aucun échec de transport, cookie envoyé ou corps privé conservé. Les détails d’exploitation et preuves restent locaux et privés.

Le dashboard mesure les demandes reçues ; il n’importe pas de statistiques fournisseurs et ne démontre ni l’indexation Google ni les cartes de chaleur Clarity. Le retour à l’ancien code reste possible seulement après examen des nouveaux comptes éventuellement créés : leurs tables sont conservées, mais l’ancienne version ne reconnaîtrait pas leurs accès. Ne pas restaurer l’ancienne D1 pour ce retour.

## SEO/GEO et services externes — publication vérifiée le 4 décembre 2026

Les nouvelles sources pré-rendent le véritable accueil sans API ni contenu caché réservé aux robots, avec métadonnées canoniques et identité de l’atelier partagée avec les articles et pages historiques. Les formulaires statiques sont désactivés avant JavaScript pour empêcher un repli natif transmettant des données personnelles dans l’URL. Les liens directs de téléphone/e-mail restent utilisables. `llms.txt` ne contient que 132 liens publics canoniques ; son origine, ses chemins, ses secrets et ses liens symboliques sont contrôlés. Les dates de publication des guides sont préservées. Seule la politique de cookies est révisée au 4 décembre pour refléter OVH et la redirection Cloudflare.

Le code publié correspond au commit `1b3f198`. **821 tests réussissent : 747 Node/domaine/API et 74 Worker**, avec TypeScript et build final réussis. Le build contient **161 fichiers publics, dont 145 HTML**, et l’index `llms.txt` référence 132 liens canoniques. Les suites `public-home-seo`, `seo-entities`, `geo-discovery`, `site-privacy`, `repair-guides`, `public-assets` et `public-asset-secrets` couvrent notamment le rendu sans JavaScript, l’absence d’appel réseau de pré-rendu, les références JSON-LD résolues, les dates éditoriales, les ancres réellement rendues, les fragments et query refusés, les GET/HEAD publics et les secrets synthétiques.

La nouvelle release OVH de **326 fichiers** est active. La configuration privée a été reconduite avec seuls deux chemins de release ajustés ; même base de données, clé Resend et routage exclusif de test préservés. L’audit final effectue **928 GET anonymes**, au plus quatre à la fois, en 38,6 secondes : **445 assets** conformes par taille/SHA-256, MIME, `nosniff` et HSTS ; **604 redirections 308** à destination exacte ; **18 contrôles de confidentialité** (huit API en 401 `no-store`, dix chemins privés ou inconnus refusés) ; **cinq réponses HTTP/2 gzip** conformes. Aucun cookie, session ni mutation métier dans cet audit. Quatre passages Chrome à **1440 et 390 px**, JavaScript activé puis désactivé, valident le rendu public et les protections des formulaires statiques.

Un seul e-mail réel, expressément autorisé, a été envoyé depuis OVH : HTTP 200 et statut **Delivered** observé chez Resend. La clé reste privée côté serveur ; l’expéditeur est celui de démonstration et le domaine n’est pas vérifié. Le routage exclusif vers la boîte privée de test est conservé. Cela ne prouve pas l’envoi à des clients arbitraires ni le parcours complet des notifications métier.

Les projets GA4 et Clarity sont créés après approbation des conditions, avec les réglages limités décrits dans [le guide de consentement](docs/consentement-statistiques.md), et leurs identifiants réels sont intégrés aux fichiers servis. La recette CUA de production observe : préférences initiales toutes refusées et aucun script tiers ; GA4 seul chargé pour la seule finalité statistique ; balise et runtime fournisseur Clarity seuls pour la seule finalité mouvements ; ancre publique `#etapes` sans rechargement ; passage au formulaire dans un document neuf sans script tiers, puis retour avec Clarity ; retrait par Tout refuser dans un document neuf sans script tiers. Aucune erreur ni alerte console observée. Les préférences sont remises à leur état initial, deux finalités refusées.

GA4 affiche réellement des premières visites et `page_view` en temps réel. Le tableau Clarity n’affiche encore aucun enregistrement au dernier contrôle : réception des sessions et cartes de chaleur restent à confirmer. La recette CUA constate les scripts et documents, sans moniteur réseau HTTP ; elle ne prouve pas exhaustivement l’absence de tout ping fournisseur. Les tests automatisés du consentement simulent ces fournisseurs. L’indexation et le rendu par Googlebot dans Search Console restent à vérifier.

Les deux passages de guides GA4 avant publication de la configuration fournisseur montraient encore deux `page_view`, dont une vue automatique. Les mesures améliorées du flux étaient déjà désactivées ; les six réglages de détection automatique de la balise Google avaient été sauvegardés mais restaient en brouillon. La modification a ensuite été envoyée et publiée dans une nouvelle version, dont l’état Publiée est confirmé. Aucun script Tag Manager n’a été ajouté à l’application et aucun nouveau build n’est nécessaire pour ce réglage distant. La réception GA4 est prouvée, mais aucune nouvelle visite après cette publication ne démontre la déduplication exacte ; propagation ou cache éventuels ne sont pas mesurés. Au retrait final, les deux choix de consentement sont de nouveau refusés et aucun script fournisseur n’est observé. Les onglets temporaires de test et de configuration sont fermés.

## Bascule initiale de production OVH — 4 décembre 2026

Le nouveau site PHP/MySQL remplace WordPress sur **https://reparapid.fr**. Le paquet initial de **325 fichiers** a été contrôlé à distance ; les correctifs de publication du bootstrap CLI et de la réponse PHP sont vérifiés séparément. Après gel et drainage de la source Cloudflare, l’export final a été importé transactionnellement puis relu : contenu exact et révisions des ateliers, comptes et hachages, préférences, payloads, statuts et tentatives d’e-mail conservés ; sessions, limites et claims temporaires exclus. La cible OVH a été ouverte aux écritures après cette comparaison. Aucun compte réel réinitialisé et aucun nouveau dossier fictif créé en production pour cette validation.

L’accueil et l’API publique répondent 200 ; les routes privées anonymes contrôlées répondent 401 `no-store`. `www` redirige en 308. Un contrôle HTTP/2 avec décompression a reproduit une erreur de protocole liée au `Content-Length` manuel non aligné sur la compression OVH. Après retrait de cet en-tête applicatif, GET compressé et HEAD réussissent ; le HTML décompressé a le SHA-256 du build. L’audit live valide **444/444 entrées d’assets par taille et SHA-256** : 300 directes et 144 via leur canonique après redirection. Les **604/604 formes de redirection** répondent 308 avec la destination exacte. Leur union contient **904 URL** ; les 144 entrées communes sont des alias `index.html`, pour lesquels le routeur privilégie la redirection. Cinq contrôles supplémentaires HTTP/2 avec gzip — accueil, script de recherche, JavaScript principal, CSS et catalogue de guides — répondent 200 sans erreur curl, avec le hash décompressé attendu et sans `Content-Length` applicatif.

Les **18/18 contrôles de confidentialité** passent : huit API anonymes en 401 `no-store`, neuf chemins privés en 403/404 et une URL réellement inconnue en 404, sans redirection générique vers l’accueil. L’audit effectue 931 GET, au plus quatre à la fois, sans session, cookie ni mutation. Les résultats agrégés seuls sont documentés ; le rapport détaillé reste privé.

La recette navigateur vérifie l’accueil chargé, le refus des cookies, la sélection d’une PS5 conduisant à l’étape 2 du formulaire et l’affichage de la connexion ; aucun message d’erreur console observé. Elle ne constitue pas une nouvelle connexion authentifiée avec un mot de passe de production : la conservation des empreintes est établie par la comparaison post-import. Les tests ciblés d’outils de migration, de redirection Cloudflare, d’émission PHP et des frontières HTTP réussissent ; les nombres des suites complètes antérieures restent attachés à leur date. Six tests ciblés de transfert et huit tests de redirection réussissent. Le test natif du frontcontroller réussit aussi : GET/HEAD, fichiers privés, Host/www, origine, type et taille du corps, erreurs API neutralisées. Un premier processus local bloqué a été arrêté ; le passage original a ensuite réussi sous une échéance de 18 secondes, sans blocage reproduit.

L’ancien Worker est retiré du service applicatif et sa redirection est déployée sur 100 % du trafic : accueil et URL de guide avec paramètres en 308 vers reparapid.fr ; `/api/store` en 410 `no-store`. Le code n’accède plus à la D1 ; les assets et le CRON sont retirés de la configuration, tandis que le binding et la base source restent conservés. Les tests ciblés de `cloudflare/migration-redirect.mjs` couvrent aussi HEAD, les chemins `//`, le port, les identifiants d’URL, l’absence de lecture du corps et les invocations planifiées inertes.

L’archive finale WordPress a été prise sous maintenance, avec sortie tar sans modification pendant la lecture. SHA-256 et CRC gzip jusqu’à EOF vérifiés ; chemins sans traversée et fichiers attendus présents. Un lien symbolique est conservé comme métadonnée sans être suivi. WordPress complet est isolé hors du chemin publié ; les DNS du domaine principal, de `www` et les MX restent inchangés. Aucun contenu de configuration ni donnée client n’est exposé par ces contrôles.

**Limites de la recette de bascule :** les tests ultérieurs d’e-mail et de consentement sont décrits ci-dessus ; ils ne changent pas la portée de l’import initial. Le destinataire privé unique est toujours conservé et le domaine d’expédition reste à vérifier. La publication SEO/GEO active les balises et confirme GA4, tandis que les enregistrements Clarity restent à contrôler. Aucune recette de paiement, expédition ou parcours complet sur un nouveau dossier réel n’est revendiquée. Après des écritures OVH, tout retour arrière exige gel, sauvegarde et rapprochement des nouvelles données avant une reprise de la source.

## Connexion MySQL compatible avec OVH — 4 décembre 2026

À la demande explicite de l’utilisateur, le mode privé `database.tlsMode=encrypted` permet TLS sans vérifier l’identité du certificat. `verify-full` reste le défaut ; les autres règles de DSN, fichier CA, sessions, CSRF et isolation sont conservées. La régression est d’abord reproduite puis le mode ajouté. **19/19 suites PHP/MySQL**, aucun échec ni test ignoré, et **neuf contrôles TLS locaux** réussissent. Les quatre contrôles stricts précédents restent actifs ; les cas ajoutés prouvent le chiffrement avec une chaîne non approuvée ou un nom différent et le refus d’un serveur sans TLS. Une fixture de protocole observe une connexion et **zéro octet client d’authentification** lorsque `CLIENT_SSL` est absent, après fermeture effective des sockets. Serveurs, certificats et données de test sont temporaires et nettoyés.

Le nouveau paquet transféré sur OVH présente **325 fichiers conformes** au manifeste ; les **18 fichiers PHP** passent le contrôle syntaxique de PHP 8.4.28. Son plan de connexion demande TLS et désactive seulement la vérification du certificat en mode explicite, sans tentative SQL pendant ce contrôle. L’audit des dépendances du 4 décembre retourne **zéro vulnérabilité déclarée**. Aucun nouvel envoi réel ni transfert de données clients de production ne découle de ces vérifications.

## Recette du port PHP/MySQL OVH — 3 décembre 2026

La commande `PHP_BINARY=/chemin/php npm run test:ovh-php` orchestre toutes les suites de `tests/ovh-php`. Elle vérifie d’abord PHP 8.4+ 64 bits et ses extensions, compile le domaine JavaScript de référence et exige une instance MySQL locale de test. Chaque fichier de suite reçoit sa propre base neuve `reparapid_test_*` à suffixe aléatoire. Les collisions, cibles distantes et nettoyages de bases non créées par le contrôleur sont refusés ; aucun schéma fourni par l’appelant n’est réinitialisé. Un runtime absent ou un test ignoré fait échouer la commande. Voir [la procédure locale OVH](ovh/README.md#recette-locale) pour les variables de test.

Les suites couvrent parité métier, authentification, isolation, transactions, parcours HTTP complet, export/import fictif, notifications simulées, sécurité du paquet, fichiers publics et CRON. Les vérifications Node/Worker restent dans `npm test`, sans modification de leur sélection. Cette recette locale ne constitue ni une migration de production, ni une preuve de réception d’e-mail réel.

Passage complet réussi le **3 décembre 2026** : **18 suites de fichiers réussies**, aucun échec ni test ignoré, avec PHP **8.4.15** et MySQL **8.4.11** locaux. Il inclut 21 scénarios de parité du domaine, 27 enveloppes HTTP contrôlant notamment l’ordre de lecture du corps et les variantes CGI de Host, 15 scénarios HTTP composés de cycle de vie, 11 tests d’intégration du stockage, le gel de migration et une preuve MySQL de conservation d’une base préexistante/refus de nettoyage non possédé. Toutes les bases temporaires du passage ont été nettoyées. Le passage sans utilisateur MySQL explicite prouve aussi l’héritage cohérent du défaut local, après reproduction d’un échec 1045 dans une suite. Les essais négatifs PHP introuvable et DSN distant échouent explicitement avant la recette. Ce résultat local ne remplace pas la recette web sur OVH.

Un nouveau passage après centralisation de PDO et exigence TLS pour MySQL distant réussit : **19/19 suites**, aucun échec ni test ignoré. La régression reproduit d’abord l’acceptation d’une configuration distante sans CA, puis vérifie son refus, la syntaxe stricte du DSN et les protections du fichier CA. Les chemins application/CRON et import partagent la même connexion. Les bases fictives du passage ont été nettoyées ; aucun serveur SQL distant ni fournisseur d’e-mail réel n’est utilisé.

La commande distincte `npm run test:ovh-php:tls` réussit également **quatre scénarios TLS réels** sur des serveurs MySQL locaux jetables : CA approuvée avec SAN correspondant et chiffrement constaté ; mauvaise CA ; mauvais nom ; serveur sans TLS. Les trois derniers doivent échouer sur le transport TLS, une erreur réseau générique ne valant pas preuve. Les certificats et clés sont synthétiques, créés hors dépôt. Les processus créés sont suivis jusqu’à leur arrêt avant suppression des fichiers, y compris les commandes d’initialisation. Aucun serveur SQL distant, mot de passe réel ni e-mail réel n’est utilisé.

La lecture SSH de la cible OVH confirme PHP CLI **8.4.28 / 64 bits**, les extensions requises et une limite mémoire de 512 Mio. Dix-huit fichiers PHP du paquet isolé passent son contrôle syntaxique. Trois hachages/vérifications fictifs réussissent, en environ 200 à 213 ms par opération ; aucune donnée de compte réelle n’est utilisée. Une sonde web temporaire limitée par IP et expiration confirme ensuite PHP FPM **8.4.28 / 64 bits** et les cinq extensions applicatives ; elle est supprimée après contrôle. Un contrôle supplémentaire confirme `mysqlnd`, `openssl` et les options PDO TLS côté FPM. Le nouveau paquet TLS est transféré dans un dossier isolé : 325 fichiers conformes au manifeste, aucun fichier supplémentaire et 18 contrôles syntaxiques PHP réussis. Son bootstrap se charge effectivement depuis FPM hors de la racine publique ; le refus d’une configuration distante sans CA est aussi constaté, sans tentative SQL. Les sondes temporaires sont supprimées. HTTPS de recette est désormais vérifié avec validation stricte. La connexion MySQL de l’application reste à recetter : le certificat du service ne correspond pas au nom fourni et la chaîne est auto-signée ; l’assistance OVH est sollicitée.

Le runtime local PHP 8.4 provient du [binaire macOS ARM officiel FrankenPHP 1.9.1](https://github.com/php/frankenphp/releases/tag/v1.9.1), avec taille et SHA-256 officiels vérifiés avant toute exécution. Son ancien CLI ne proposant pas le serveur `-S`, le test HTTP réel utilise son serveur natif en mode classique, limité à `127.0.0.1`, avec URI originale conservée et toutes les routes traitées par le point d’entrée du paquet. Les assertions sont identiques. Ce passage a reproduit puis corrigé l’absence de Host dans `getallheaders()` de ce SAPI : repli uniquement sur `HTTP_HOST` standard si Host est absent, sans priorité sur un en-tête existant ni utilisation d’un en-tête de proxy. Un précédent passage de 16 suites avec PHP 8.6.0 était également réussi ; PHP 8.5.13 a seulement fait l’objet d’un contrôle de version/extensions, sans recette complète annoncée.

## Routage public et validation Node/Worker — 3 décembre 2026

**794 tests réussis (728 Node/domaine/API et 66 Worker)**, aucun échec ni test ignoré. Le routeur réel et la liste des URL autorisées pour le suivi partagent désormais la détection des fragments publics de l’accueil. Les deux régressions vérifient que chaque fragment suivi rend la vitrine, que les pages privées restent exclues et que le rechargement de confidentialité empêche leur rendu prématuré. Les identifiants GA4 et Clarity restent absents ; aucun transfert effectif de données vers ces services n’est annoncé.

Les cinq nouveaux tests de gel Node/Worker vérifient les mutations en 503 avec Retry-After, la conservation du contrôle d’origine, les lectures privées, l’isolation, l’absence de nouveaux traitements d’e-mails et leur reprise. La régression PHP équivalente utilise un MySQL temporaire et un transport simulé. Le flag reste désactivé par défaut ; aucune activation de production ni annulation instantanée des anciens travaux n’est annoncée.

La dépendance de développement WebSocket de Miniflare est forcée à `ws` 8.23.1 ; l’audit de dépendances, l’installation sans scripts et le démarrage réel Miniflare/WebSocket ont été vérifiés. TypeScript et le nouveau build isolé pour `https://reparapid.fr` passent : **134 modules, 160 fichiers publics, 145 documents HTML**. Le warning historique du bundle applicatif supérieur à 500 kB reste présent. Le paquet PHP inclut aussi les **139 médias historiques** vérifiés, avec une liste stricte de 444 chemins d’assets et 604 formes de redirection. Il ne contient ni base ni secret de production et n’est pas encore déployé sur le domaine principal. Une copie isolée sans configuration privée est vérifiée à distance sur OVH. Les correctifs préparés ne sont pas annoncés comme publiés sur Cloudflare.

## Résultat précédent : consentement et préparation des statistiques — 1er décembre 2026

**787 tests réussis (721 Node/domaine/API + 66 Cloudflare)**, aucun échec ni test ignoré. TypeScript validé. Les douze tests `site-privacy` vérifient identifiants publics stricts, choix explicites et expiration à 180 jours, refus des URL privées ou inconnues, cookies de mesure séparés des sessions, absence de balise avant accord, indépendance des finalités, métadonnées publiques, consentement publicitaire refusé, retrait et suspension du routage avant affichage privé. Une mutation de la condition d’accord Analytics est détectée puis restaurée. Les tests Node/Worker contrôlent les CSP autorisant les fournisseurs uniquement sur l’HTML public réussi. La génération vérifie le bootstrap en premier dans le head et ses deux assets indépendants sur tous les documents.

Le build isolé contient **133 modules / 160 fichiers publics**, avec le warning historique de bundle applicatif supérieur à 500 kB. Aucun schéma, contrat de réparation ou donnée D1 modifié. Les tests fournisseurs sont simulés : ils ne prouvent pas la réception dans des comptes Analytics ou Clarity. Les identifiants restent absents tant que ces projets ne sont pas créés et vérifiés.

Recette navigateur sur SQLite en mémoire : panneau à l’accueil, choix par finalité conservé après rechargement, Tout accepter puis Tout refuser, réouverture et fermeture Échap. À 1280 px et 320 px réels, panneau et dialogue restent lisibles sans débordement horizontal ; le dialogue mobile défile et permet le refus. Politique à jour contrôlée à 320 px. L’article charge seulement le script autonome, sans bundle administratif. La connexion à l’espace client conserve le bouton Cookies, sans bannière initiale ni script fournisseur ; aucune erreur console observée sur cet écran. Aucun compte de réparation, dossier, paiement ou e-mail réel créé.

Publication Cloudflare vérifiée sur **100 % du trafic** : les **160 fichiers publics** sont identiques au build par SHA-256, trois API privées refusent les accès anonymes en 401 et cinq fichiers sensibles/inconnus répondent 404. CSP/HSTS/nosniff et absence de cookie serveur anonyme contrôlées. Le panneau rouge/noir est visible sur l’accueil publié ; capture conservée hors dépôt. Les métadonnées de révision/génération D1 et les compteurs de notifications sont identiques avant/après. Aucun schéma ni secret serveur modifié ; aucune bascule OVH ou DNS.

Une vérification ciblée finale de 29 tests contrôle aussi la régénération du site : un seul bootstrap, mêmes 160 fichiers et mêmes SHA-256, sans nouvelle publication nécessaire.

Les comptes Analytics et Clarity restent à finaliser après validation du compte propriétaire et des conditions. Aucun identifiant fictif n’est déployé ; aucune réception de données dans ces services n’est annoncée.

## Résultat précédent : accès bancaire et virement du diagnostic — 23 novembre 2026

**775 tests réussis (709 Node/domaine/API + 66 Worker)**, aucun échec ni test ignoré. Les cinq nouveaux scénarios ont échoué avant correction : défaut bancaire absent d’un devis payant à retour gratuit, coordonnées masquées après acceptation et ancien accord vide non alimenté par le défaut privé. Les assertions vérifient ensuite propriété, absence de mutation en lecture, conservation des coordonnées déjà figées, libellé stable et arrêt de la demande de paiement après enregistrement par le magasin. L’objet interne de reçu reste absent du portail ; seul un booléen est projeté. Les branches existantes de gratuité, retour, rachat et archives restent testées.

Une inversion volontaire de `repairAmount > 0` dans la projection fait échouer les deux tests API ciblés Node/Worker. La source est restaurée à l’identique et ces deux tests repassent. TypeScript, build isolé de **133 modules / 158 fichiers** et assemblage Worker à blanc réussis. Les gardes d’assets source et générés sont inchangées, ainsi que le warning historique du bundle supérieur à 500 kB. Aucune dépendance ni migration SQL ajoutées ; CGV toujours en version 2026-11-23.2.

Recette sur SQLite en mémoire : nouvel onglet du menu, raccourci des réglages, lien depuis le diagnostic, sauvegarde d’un compte fictif, préremplissage, restauration explicite du défaut et publication de la proposition. Le portail affiche **79,95 €** pour le devis accepté et **12,50 €** pour les frais d’un autre dossier refusé, sans les cumuler. Copie du libellé réussie ; un dossier déjà réglé ne propose plus de virement. Un ancien accord vide reprend le défaut sans réécriture et conserve la référence de dossier. Aucun compte bancaire réel, accord commercial réel, paiement, message fournisseur ni client de production utilisé.

Contrôles à **1280 et 320 px réels** : onglet accessible par le menu mobile, formulaire bancaire et coordonnées du devis sans débordement horizontal. Aucune erreur/alerte console capturée. Capture du nouvel onglet vide conservée hors dépôt ; déconnexions client/admin vérifiées, onglets temporaires fermés, viewport réinitialisé et serveur arrêté. La consultation anonyme du site publié montre la connexion requise, pas le formulaire bancaire privé.

Publication vérifiée sur **100 % du trafic Cloudflare** : neuf fichiers/pages identiques au paquet par SHA-256, présence des nouveaux textes et de la route de l’onglet dans le JavaScript servi, CSP/HSTS/nosniff conservés et aucun cookie public supplémentaire. Cinq routes privées 401 et trois fichiers privés 404. Révision/génération et répartition des notifications D1 identiques avant/après. Secrets et destinataire privé de test conservés ; aucun compte, dossier, préférence bancaire, paiement ou message de production créé pendant la recette. Aucun envoi réel ni réception d’e-mail prouvée ; reparapid.fr et ses DNS restent inchangés. Retour possible par republication d’une version compatible avec les champs existants, sans restauration de D1.

## Résultat précédent : virements et récupération après réparation — 23 novembre 2026

**770 tests réussis (704 Node/domaine/API + 66 Worker)**, aucun échec ni test ignoré. Les tests ont d’abord reproduit les scénarios manquants avant implémentation. La recette partagée de cycle de vie sur Node et Worker vérifie les choix retrait/envoi, les deux audiences, l’absence de doublons lors des répétitions et l’absence d’adresse/téléphone dans les notifications, avec un fournisseur simulé. Le parcours fonctionne aussi sans configuration d’envoi.

Les scénarios bancaires couvrent validation IBAN/BIC, réglage privé sans héritage entre ateliers, absence du défaut dans les projections publiques, sauvegarde obsolète, référence stable et unique, coordonnées figées et anciens dossiers/manuels/retours gratuits. Une inversion volontaire de la condition de contrôle IBAN fait échouer les tests ; la source et sa compilation sont restaurées avant la validation finale. Les exemples utilisent un IBAN de démonstration publié, sans coordonnées bancaires du magasin.

Les scénarios de récupération couvrent étape terminée, propriétaire et atelier, champs stricts, retrait sans adresse, envoi avec destinataire/adresse, confirmation magasin avec suivi, identifiants obsolètes, répétitions sans mutation, interdiction de modification ordinaire et protection du propriétaire initial. Aucune nouvelle opération de paiement ; les retours payants après refus ou diagnostic irréparable restent couverts. Les preuves de CGV anciennes restent conservées ; la version courante est 2026-11-23.2.

Recette sur SQLite en mémoire : réglage bancaire vide, refus d’un IBAN invalide, sauvegarde/rechargement des coordonnées fictives, préremplissage d’une nouvelle proposition, affichage du libellé et copie réussie. Choix retrait et envoi gratuit confirmés dans le portail, puis remise et expédition avec suivi confirmées dans l’atelier ; les statuts de la liste sont cohérents. Les deux nouveaux aperçus proposent les variantes retrait/envoi pour Client/Magasin sans adresse réelle. Aucun appel au service d’e-mail ni paiement réel pendant la recette.

TypeScript, build final de **132 modules / 158 fichiers** et assemblage Worker à blanc réussis. Le paquet est produit dans un répertoire temporaire isolé et passe les gardes d’assets source et générés ; le warning historique du bundle supérieur à 500 kB reste présent. Aucun schéma SQL ni dépendance ajoutés. Les anciennes coordonnées d’exemple sont exclusivement dans la recette temporaire hors dépôt.

Le contrôle mobile du portail et du formulaire d’envoi confirme **320 px réels**, avec largeur de document de 320 px ; libellé bancaire copiable, modal et adresse sans débordement horizontal. Une anomalie de réconciliation React a été reproduite en changeant de dossier : les composants frères avaient la même clé. Leurs clés distinctes corrigent la carte résiduelle ; plusieurs allers-retours entre dossiers montrent ensuite une seule carte et un seul message de succès. Le paquet final a été revérifié après correction. Aucune erreur/alerte console capturée. Aperçu bureau conservé hors dépôt, déconnexions vérifiées, onglets et serveur de recette fermés, viewport restauré.

Publication vérifiée sur **100 % du trafic Cloudflare** : neuf fichiers/pages conformes au paquet par SHA-256, version et nouveaux textes présents dans le JavaScript servi, en-têtes de sécurité conservés, aucun cookie public supplémentaire. Cinq routes privées refusées en 401, dont les deux nouvelles actions POST de récupération, et trois chemins privés refusés en 404. Révision/génération D1 et répartition des notifications identiques avant/après. Aucun compte, dossier, virement, préférence bancaire ou message de production créé pour la recette. Secrets et routage privé de test conservés par la publication ; aucune réception réelle d’e-mail prouvée. Le domaine reparapid.fr et ses DNS restent inchangés. Pour revenir, republier une version compatible avec les champs optionnels bancaires et de récupération ; ne pas restaurer ou réinitialiser la D1.

## Résultat précédent : e-mails et retrait du dispositif de rétractation client — 23 novembre 2026

**753 tests (688 Node/domaine/API + 65 Worker)**, aucun échec ni test ignoré. Quatre scénarios nouveaux vérifient progression réelle du dossier, retours/rachats sans faux parcours de réparation, marque/URL publique fixe sans donnée client, CSP de l’aperçu avec seul logo local et liens neutralisés. Une inversion de la branche irréparable est détectée par les tests, puis le code est restauré. Le contrôle ciblé notifications/livraison/aperçu compte 83 tests ; le scénario CSP ajouté ensuite est également vert.

Un nouveau contrôle du retrait refuse `withdraw` dans le parseur et l’application de requête, pour nouveaux et anciens dossiers et chaque contexte. Les scénarios API Node/Worker vérifient rejet 400 sans mutation, conditions courantes, projection des anciennes preuves et impossibilité de réécriture par sauvegarde ordinaire. Les tests historiques de domaine/accusés restent actifs ; les fixtures de déclaration ne constituent pas une fonctionnalité client publiée.

Recette HTML de mails fictifs sur serveur local : bureau et 320 px, réception et devis sans débordement, versions client/magasin, logo PNG chargé et frise correcte après accord. L’iframe isolée affiche le logo et ne contient aucun lien actif. Aucun appel Resend, e-mail réel ni client de production créé. Rendu Gmail/Outlook natif non vérifié ; la structure utilise tables et styles en ligne avec adaptation mobile documentée par Gmail.

TypeScript, build final de 126 modules / 158 fichiers et dry-run Worker réussis. Recette du portail sur base en mémoire : aucun bouton/lien de rétractation ni rappel du délai dans un dossier courant, devis accepté consultable, confirmation conservant seulement les CGV, aucun accord ou paiement réel confirmé. L’ancien lien affiche les CGV. L’aperçu réel dans le backoffice charge le logo, neutralise les liens et propose 16 événements visibles ; l’action rapide de lancement existe sans garde de délai. Déconnexions vérifiées. L’essai de viewport du portail est resté à 1280 px : ne pas le compter comme une recette mobile ; le HTML des e-mails a bien été contrôlé à 320 px. Paquet isolé de 158 fichiers vérifié après découverte de répertoires dupliqués dans la sortie locale, en conservant aussi le script de recherche des guides référencé par les pages générées. Publication vérifiée sur 100 % du trafic Cloudflare : neuf fichiers/pages identiques au paquet par SHA-256, en-têtes de sécurité présents, aucun cookie public supplémentaire, trois API privées 401 et trois fichiers privés 404. Révision/génération D1 et répartition des notifications identiques avant/après. Aucun compte, dossier ou message créé en production ; secrets d’envoi et routage de test conservés. Aucun envoi ni réception réelle vérifié pendant cette recette. L’absence de fonction de rétractation en ligne reste un point de conformité juridique identifié, distinct du succès des tests techniques.

## Résultat précédent : politique de cookies — 23 novembre 2026

**748 tests réussis (683 Node/domaine/API + 65 Cloudflare)**, aucun échec ni test ignoré. Un nouveau scénario vérifie qu’une mise à jour de la politique utilise sa propre date dans le manifeste, le document et le sitemap, sans renouveler artificiellement toutes les pages historiques. Les tests de sécurité existants contrôlent les véritables cookies de connexion Node/Worker et les déconnexions indépendantes. TypeScript et build de 125 modules / 158 fichiers validés ; 144 pages statiques et 145 URL canoniques, sans changement de contrat d’API ou d’authentification.

Recette navigateur sur base SQLite en mémoire : tableau sémantique des deux cookies, coordonnées, durées, date et lien CNIL, affichage bureau et à 320 px sans débordement constaté. Les intitulés juridiques renvoient à la même page statique ; aucune nouvelle boîte de consentement, traceur ou stockage n’est créé. Les CGV et leurs preuves restent inchangées. Warning historique du bundle supérieur à 500 kB conservé.

Publication vérifiée sur 100 % du trafic Cloudflare depuis un build temporaire isolé de 158 fichiers, après refus des sorties partagées concurrentes/inattendues. Six fichiers/pages conformes par SHA-256, politique anonyme sans cookie déposé, version du 23 novembre 2026 et alias 308 corrects, trois routes privées 401 et trois chemins privés 404. Métadonnées de révision/génération D1 et nombre de notifications identiques avant/après. La liste d’assets et les en-têtes de sécurité restent stricts. Configuration Resend désormais enregistrée : clé ajoutée par l’utilisateur, expéditeur de démonstration, adresse de réponse du magasin et destinataire de test présents comme secrets ; activation globale confirmée. Les valeurs n’ont pas été lues et aucun envoi réel n’a été effectué pendant cette recette.

## Résultat précédent : routage des e-mails de test — 23 novembre 2026

**747 tests réussis : 682 Node/domaine/API et 65 Cloudflare**, aucun échec ni test ignoré. Les nouveaux scénarios ont d’abord échoué avant implémentation ; la recette ciblée de livraison et cycle de vie compte **94 tests verts**. TypeScript et build **125 modules / 158 fichiers** réussis, sans nouvelle dépendance et avec le warning historique de bundle supérieur à 500 kB.

`tests/notification-delivery.test.mjs` vérifie qu’une seule boîte de test reçoit les deux audiences, sans CC/BCC ni modification des adresses habituelles. La configuration exige une adresse valide ; une valeur invalide bloque avant prise de message ou consommation de tentative. Propriétaire/contact initial restent contrôlés et les reprises conservent contenu et clé d’idempotence. Les exemples utilisent seulement des adresses fictives et un transport simulé.

Les trois scénarios partagés ajoutés dans `tests/lifecycle-mail-suite.mjs` s’exécutent sur Node et Worker : statut admin explicite, destination privée absente de la vitrine et du portail client, refus anonyme, redirection effective des deux audiences, reprises planifiées et absence d’héritage du routage dans un atelier distinct. Une adresse de test principale invalide ne suspend pas les messages de cet autre atelier. Bases SQLite en mémoire et D1 simulée, aucune production réinitialisée.

Recette réelle sur base en mémoire : compte administrateur et boîte de test fictifs, bandeau **Mode test : destinataire unique** visible à 1280 et 320 px, pas de débordement malgré une longue adresse, indication distincte du service non configuré et activation indisponible. Aucun avertissement/erreur console capturé, déconnexion confirmée et viewport restauré. Aucun envoi réel ; la clé Resend et l’expéditeur restent absents en production. Publication contrôlée sur 100 % du trafic : sept pages/fichiers identiques au build par SHA-256, quatre routes privées refusées en 401, trois fichiers privés 404 et API publique conservant son allowlist. Absence de la boîte personnelle dans les fichiers et réponses publics contrôlés. Le secret de routage est présent sans lecture de valeur ; clé Resend et expéditeur toujours absents. Révision/génération D1 et nombre de notifications inchangés. Aucun dossier, préférence métier, compte ou message de production créé pendant la recette.

## Résultat précédent : reprise SEO et retours visuels — 22 novembre 2026

**734 tests réussis (672 Node/domaine/API + 62 Cloudflare)**, aucun échec ni test ignoré. TypeScript et build réussis : **125 modules, 158 fichiers publics**, dont 144 pages statiques ; sitemap de 145 URL. Le warning historique du bundle supérieur à 500 kB reste présent. Aucune dépendance applicative ajoutée.

`tests/legacy-seo.test.mjs` confronte l’inventaire public indépendant aux routes : les 31 URL HTML aboutissent à 22 chemins conservés ou 9 redirections vers un document final, sans chaîne. Les 139 alias médias restent explicitement différés et ne deviennent pas des pages consoles sans rapport. Le contrôle ciblé `/accueil/ → /` est ajouté séparément. Les tests de guides étendent GET/HEAD Node/Worker aux 21 nouvelles pages et aux 18 redirections déclarées, conservent les refus des fichiers privés, des chemins encodés et des liens symboliques, et vérifient unicité des titres/descriptions, H1, canonical, JSON-LD analysable et absence de bundle applicatif. Un build temporaire sous `PUBLIC_SITE_ORIGIN=https://reparapid.fr` prouve l’alignement des métadonnées sans changer le défaut workers.dev.

Recette navigateur sur base SQLite **en mémoire** : hubs consoles et smartphones sur bureau et à 320/390 px, page Apple à 390 px, aucun débordement horizontal constaté. Recherche « ps5 », sélection directe vers l’étape panne, focus de titre et animation brève de progression contrôlés. Les transitions de 120–180 ms et les règles `prefers-reduced-motion` sont présentes ; la préférence système réduite n’a pas été activée dans cette recette. Aucun compte créé, formulaire final envoyé ou mail réel.

Publication workers.dev vérifiée : 25 documents contrôlés par SHA-256 (accueil, 21 pages reprises, trois catalogues de guides), cinq autres assets conformes et 18 redirections directes. API publique conforme, trois routes privées 401, sept chemins inconnus/privés 404 ; `/wp-config.php` est refusé en amont par Cloudflare en 403. Headers CSP/HSTS/nosniff et garde-fou de secrets sur les textes vérifiés. Métadonnées de révision/génération D1 et nombre de notifications identiques avant/après ; aucune migration ni modification métier.

L’inventaire couvre les URL publiques découvertes, sans accès Search Console/journaux historiques. Les fichiers des 139 médias doivent être préservés avant la bascule. Le domaine et le WordPress d’origine restent inchangés.

## Résultat précédent : durcissement sécurité — 22 novembre 2026

**729 tests réussis : 667 Node/domaine/API et 62 Cloudflare**, aucun échec ni test ignoré. Les 35 scénarios ajoutés comprennent 29 contrôles du garde-fou sur les secrets et six scénarios de désactivation/activation explicite des inscriptions d’ateliers. Les reproductions initiales échouaient avant implémentation. Les 61 tests ciblés d’assets (29 nouveaux et 32 existants) et les 42 tests d’inscription/SaaS vérifient le détail ; la suite complète inclut leurs tests utiles.

Le build refuse des clés reconnaissables et PEM privés en HTML/JS/CSS, y compris dans les guides, ainsi que la valeur exacte des cinq variables serveur contrôlées. Les tests couvrent valeurs opaques, JSON échappé, PEM RSA/OpenSSH/chiffrés et marqueurs fictifs ; même une valeur configurée contenant DUMMY reste interdite. L’erreur et sa pile ne reproduisent pas la valeur. Les identifiants publics et textes sur les mots de passe restent autorisés. Les valeurs inconnues d’un format arbitraire et les fichiers binaires ne sont pas couverts par cette heuristique ; aucun secret réel n’est utilisé dans les tests.

L’ancienne inscription publique d’ateliers répond 404 par défaut, avant lecture du corps, hachage ou écriture/consommation de quota. Le contrat opt-in strict est vérifié sur Node et Worker ; les scénarios historiques activent explicitement la fonctionnalité et conservent les limitations persistantes. L’inscription client pour une réparation et les connexions des ateliers existants restent couvertes par la suite complète.

Audit source indépendant et ciblé terminé avant les changements : pas de clé réelle exposée ni de contournement d’accès confirmé ; un risque faible de déduction de l’existence d’un compte à l’inscription client reste identifié. La validation de boîte mail nécessaire pour le supprimer dépend d’un service d’envoi opérationnel, actuellement non configuré. Le rapport source initial reste distinct des corrections de dépendances et contrôles de publication suivants. La recherche de motifs dans l’historique Git n’a retrouvé que des valeurs fictives de tests ; aucun secret découvert n’a été utilisé pour contacter un service.

Installation propre `npm ci --ignore-scripts` validée sans postinstall, types vérifiés dans cette copie et assemblages esbuild/workerd/Wrangler vérifiés. Le lock est cohérent pour macOS et Linux x64. Vite **7.3.8** et Wrangler **4.166.0** sont figés ; audit npm complet : zéro vulnérabilité connue, développement compris. Les GitHub Actions sont épinglées aux commits officiels v4 et la CI bloque les alertes hautes/critiques avant tests, build et artefact.

TypeScript, build de **123 modules / 137 fichiers** et dry-run du Worker réussis ; warning historique de bundle supérieur à 500 kB conservé. Publication vérifiée sur **100 % du trafic** : dix assets conformes par SHA-256, catalogue des guides conforme, API publique 200 avec allowlist, douze actions privées 401, dix fichiers/chemins privés 404 et inscription d’ateliers 404 sans traitement. Headers CSP, HSTS, nosniff et garde-fou de secrets sur les textes publics servis validés. Révision/génération D1 et nombre de messages identiques avant/après, sans migration ni modification métier. Les secrets d’envoi restent absents ; aucun mail réel ni compte client de production utilisé.

## Résultat précédent : conditions, rétractation, réseaux et espace e-mails — 22 novembre 2026

**694 tests réussis : 632 Node/domaine/API et 62 Cloudflare**, aucun échec ni test ignoré. Suite complète exécutée avec Node **24.22.3**, compilation du domaine et TypeScript validés. Build final : **123 modules / 137 fichiers publics**, dont 123 pages de guides. Le warning historique de bundle supérieur à 500 kB est conservé. Audit des dépendances de production : zéro vulnérabilité ; aucune dépendance ajoutée ou mise à jour.

`tests/repair-legal.test.mjs`, `tests/legal-receipts.test.mjs` et les scénarios Node/Worker de `tests/proposals-api.test.mjs` couvrent l’acceptation explicite, la version courante exigée pour un nouvel accord principal, le texte injecté par le serveur, les déclarations de démarrage anticipé, la conservation des anciens accords et les répétitions. Les preuves restent figées quand les CGV ou coordonnées changent ; leurs champs ne peuvent pas être forgés, effacés ou transférés par une sauvegarde ordinaire. Les ateliers distincts n’utilisent pas les CGV de VESTY GAMES 3.

Les scénarios de rétractation vérifient propriétaire, version de proposition, contrat accepté, idempotence, déclaration horodatée et absence de modification automatique de l’étape, des pièces, des coûts ou des paiements. Un ancien accord sans preuve nouvelle peut notifier sa rétractation. Le repli vers l’adresse du compte authentifié est couvert lorsque la fiche de contact historique a une adresse vide ; une adresse renseignée reste prioritaire. Le POST de source documentaire est contrôlé sur Node et Worker : session fraîche, CSRF, corps vide strict, projection isolée et absence de mutation métier. Les documents texte utilisent la preuve d’origine, contiennent les conditions et le formulaire utiles et ne divulguent ni diagnostic interne ni instructions bancaires.

Les contenus publics identifient VESTY GAMES 3 et laissent explicitement à compléter le médiateur et les autres informations non confirmées. La lecture des textes et les tests du parcours ne constituent pas une validation juridique complète. Le magasin vérifie manuellement le délai de rétractation avant intervention ; la réception d’une déclaration ne calcule pas le droit applicable ni ne rembourse automatiquement. Les réseaux Instagram et TikTok utilisent des liens simples vers les comptes du magasin ; aucun message social ou e-mail réel n’est envoyé pour la recette.

La tranche d’aperçu ajoute huit scénarios (quatre unitaires, quatre Node/Worker), reproduits rouges puis verts ; la suite ciblée notifications/API/aperçu totalise **34 tests réussis**. Elle vérifie les 17 événements et les deux audiences, le rendu partagé, les variantes, les requêtes strictes, l’accès administrateur, l’isolation et l’absence de consultation des dossiers, de mutation, de file ou d’appel fournisseur. Ces scénarios font partie de la suite complète ci-dessus.


Recette navigateur sur **SQLite en mémoire**, avec identités fictives : acceptation payante sans commencement anticipé, acceptation d’un devis gratuit avec demande et reconnaissance explicites, téléchargement de la confirmation, rétractation confirmée et accusé téléchargeable. Les documents contiennent la preuve et l’adresse authentifiée de repli attendues, sans notes privées ni instructions bancaires. La liste magasin signale la rétractation et supprime l’action rapide ; l’alerte apparaît dans le dossier. Les trois réparations restent au diagnostic, sans paiement ni appel fournisseur.

Le nouvel onglet E-mails comporte **34 interrupteurs / 17 aperçus**. Deux choix client/magasin sont désactivés, enregistrés puis retrouvés après rechargement ; un brouillon résiste à l’actualisation. Aperçus client et magasin, situation de rachat et format texte vérifiés. Le modèle HTML réel apparaît sous la CSP existante. Un défaut de lecture de fin de message sur mobile a été reproduit puis corrigé : l’iframe reste isolée, sans script, ressource externe, formulaire ni lien actif, et peut défiler au clavier. Contrôles à **1280, 390 et 320 px**, sans débordement horizontal ; fin du message de rétractation lisible à 320 px. Aucune erreur console applicative constatée. La pause/reprise et l’historique d’échecs restent couverts par les tests et la recette du 20 novembre, sans nouvelle délivrabilité réelle affirmée.

Pages CGU/CGV/mentions/rétractation et liens sociaux contrôlés ; sommaire et mise en page responsive vérifiés. L’impression physique et une réception réelle d’e-mail ne sont pas testées. Captures hors dépôt, serveurs temporaires arrêtés, onglets de recette temporaires terminés et viewport réinitialisé.

Publication confirmée sur **100 % du trafic Cloudflare** : dix assets principaux et le HTML du catalogue des guides identiques au build par SHA-256, API publique 200 avec allowlist et **douze routes/actions privées 401**, incluant l’aperçu GET et le POST de source documentaire client. Le navigateur publié charge le bundle final, affiche les CGV du 22 novembre et les deux comptes sociaux attendus. Révision/génération de l’atelier et nombre de messages de la file D1 identiques avant/après ; aucune migration ni modification métier de production. Les noms des secrets sont contrôlés sans lire leur valeur : `RESEND_API_KEY` et `MAIL_FROM` restent absents. Aucun e-mail réel ni compte/dossier de production créé pour cette recette.

## Résultat précédent : e-mails client/magasin et préférences — 20 novembre 2026

**662 tests réussis : 600 Node/domaine/API et 62 Cloudflare**, aucun échec ni test ignoré. Les tests vérifient aussi que le magasin principal reprend exactement le contact canonique affiché sur la vitrine si aucun réglage n’a été enregistré, sans persister cette projection ; un atelier distinct ne l’hérite jamais, et une adresse vide explicite reste respectée. Les nouveaux scénarios reproduits rouges puis verts couvrent les deux audiences sur la création (inscription initiale et deuxième demande incluses), les étapes, les propositions et leurs versions, l’accord/refus, le virement déclaré/reçu, le retour expédié et le rachat finalisé. Une décision ne double pas le changement de statut ; les répétitions et conflits ne produisent aucun nouvel envoi.

Contrôles supplémentaires : préférences strictes par audience/événement, pause, annulation sélective atomique, adresse manquante ou modifiée, transfert de propriétaire, session/origine/CSRF, ateliers distincts avec identifiants identiques et historique client filtré. Les erreurs d’insertion magasin après insertion client annulent toute la sauvegarde, y compris le compte et la session à l’inscription. Une erreur d’annulation annule aussi les préférences. Une modification de révision entre lecture du propriétaire/contact et tentative empêche le départ sans consommer d’essai. Les anciens messages et identifiants d’atelier restent lisibles/relançables ; les métadonnées malformées échouent seules et ne bloquent ni file ni interface.

TypeScript et build final réussis : **117 modules**, **137 fichiers publics**, dont 123 guides. Warning historique de bundle supérieur à 500 kB conservé. Audit npm : zéro vulnérabilité dans les dépendances de production ; cinq alertes hautes existantes dans les outils de développement Vite/Wrangler et leurs dépendances, hors bundle Worker servi. Aucune dépendance ajoutée ou mise à jour dans cette évolution.

Recette navigateur sur SQLite **en mémoire**, avec un administrateur, un client et un dossier fictifs : 32 cases (16 événements × deux destinataires), sauvegarde et rechargement, brouillon gardé à l’actualisation, navigation clavier, pause/reprise et sauvegarde pendant la pause. L’historique affiche les deux audiences ; une ligne invalide ne casse pas le panneau et n’affiche pas de relance. Contrôles à **1280, 390 et 320 px** sans débordement horizontal. Capture hors dépôt. Base métier strictement inchangée, deux appels au transport simulé et **zéro envoi réel** ; serveur arrêté, onglet de recette fermé et viewport réinitialisé.

Les cinq migrations sont validées dans une D1 locale séparée. La migration additive **0005_notification_preferences.sql** est appliquée à la production Reparapid dédiée avec la configuration privée ; révision/génération de l’atelier et nombre de messages existants inchangés. Les namespaces anciens et nouveaux sont couverts par les tests SQLite/D1 ; l’extension paresseuse ne remplace pas leurs préférences. Aucun compte ni dossier de production créé ou modifié pour la recette.

Publication confirmée sur **100 % du trafic Cloudflare** : dix assets conformes au build (favicon inclus), API publique 200 avec allowlist et neuf routes/actions privées 401, dont préférences et relance. Le service d’envoi reste **À configurer** : absence vérifiée des secrets `RESEND_API_KEY` et `MAIL_FROM`, sans lecture de secrets ni test d’envoi réel. L’origine des liens est configurée côté serveur. Les préférences peuvent être préparées ; aucun historique ne sera rejoué à l’activation. Un retour au commit précédent conserve la table additive ; garder les envois non configurés ou en pause avant ce retour, sans restaurer la base métier.

## Résultat précédent : grille de trois consoles et clic direct — 19 novembre 2026

La vue d’accueil présente les 27 modèles sur trois colonnes au-dessus de 680 px, avec **PS5, Switch 2, Xbox Series** en tête ; deux colonnes sont conservées sur les petits écrans. L’ordre du catalogue partagé et celui du formulaire restent identiques. Revue indépendante : 27 identifiants uniques, aucun modèle manquant ou supplémentaire, pas de mutation du catalogue. L’ordre du DOM correspond à l’ordre visuel et reste préservé par la recherche.

Le clic sur une console ouvre directement **Version et panne**, depuis l’accueil ou l’étape 1, sans seconde validation. Reproduction avant changement : cliquer PS5 laissait le formulaire à l’étape 1 ; après changement, clic sur texte, radio et illustration testés. Les flèches natives parcourent les choix sans navigation, puis Entrée/Espace confirment ; les boutons restent une alternative. « Autre console » reste à l’étape 1 pour renseigner son modèle, y compris depuis la recherche sans résultat. Un retour suivi d’un clic sur la même famille garde la PS5 Slim et son symptôme ; changer de famille les réinitialise.

TypeScript, build et contrôles des assets réussis : **117 modules**, **137 fichiers publics**, dont 123 pages de guides. Le warning historique de bundle supérieur à 500 kB reste présent. La suite métier/API n’est pas relancée pour ce changement de présentation et de navigation cliente ; les **598 tests du 22 octobre** restent le résultat antérieur.

Recette sur SQLite en mémoire : **1440, 1024 et 768 px** donnent trois colonnes ; **390 et 320 px** en donnent deux. Aucun débordement horizontal, ordre demandé conservé à toutes ces largeurs. Les sélections par clavier, clic mobile, recherche sans résultat, modèle personnalisé et conservation des choix ont été vérifiées. La base reste strictement inchangée, sans client ni dossier créé ; serveur arrêté, onglet de recette fermé et viewport réinitialisé.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et sept routes/actions privées 401. Sur le site publié : 27 cartes, trois colonnes, PS5/Switch 2/Xbox Series en tête, puis clic PS5 arrivant directement à l’étape 2. Capture conservée hors dépôt. Aucune migration ni modification des données D1. Retour possible par nouvelle publication du commit précédent, sans restauration de base.

## Résultat précédent : modèle général puis version facultative — 22 octobre 2026

L’accueil et la première étape affichent **27 modèles généraux**, sans sous-modèles. Les versions connues sont choisies à l’étape 2 **Version et panne**, avec **Je ne sais pas** par défaut. Les recherches par variante retrouvent le modèle général ; les anciens liens de variantes restent valides. Un nouveau modèle générique **Xbox Series** évite d’inventer X ou S lorsqu’on ne sait pas. Les 38 anciens identifiants restent valides, le catalogue partagé passe à 39. La section **À chaque console, sa prochaine partie** et le champ **Accessoires prévus** sont retirés ; le contrat/API et les accessoires des anciens dossiers sont préservés.

**598 tests réussis (553 Node/domaine/API + 45 Cloudflare)**, aucun échec ni test ignoré. Ils couvrent les regroupements sans mélange de générations, la couverture des modèles, les demandes génériques sans accessoires sur Node et Worker, les pannes incompatibles et les illustrations partagées atelier/vitrine. TypeScript et build final : **117 modules**, **137 fichiers publics**, dont 123 pages de guides. Le warning historique de bundle supérieur à 500 kB reste présent.

Recette sur SQLite **en mémoire**, un client fictif et deux demandes : une **PlayStation 5 Slim** précisément choisie et une **Xbox Series** sans version. Les deux dossiers sont en attente d’envoi, sans accessoires ni paiement, sans montant de réparation défini. Le passage PS5 vers Digital retire le symptôme disque ; le passage Switch OLED vers Lite retire le dock et garde le symptôme de démarrage. Le retour à l’étape 1 garde seulement le modèle général sélectionné ; changer de modèle réinitialise version et symptômes. Navigation clavier des radios vérifiée, poursuite possible sans version. Aucun compte ni dossier réel utilisé.

Affichage contrôlé à **1280, 390 et 320 px**, sans débordement : 27 choix généraux, zéro variante affichée sur l’accueil et zéro ancienne section. Les versions sont lisibles à l’étape 2 et le champ accessoires est absent. Le portail confirme les deux modèles réellement enregistrés. Serveur arrêté après vérification, onglet créé fermé et viewport réinitialisé.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et sept routes/actions privées 401. Contrôle sur le site publié : 27 choix, aucune variante dans les cartes d’accueil, ancienne section absente ; étape 2 avec version facultative et sans champ accessoires. Capture enregistrée hors dépôt. Aucune migration ni modification des données D1 de production.

## Résultat précédent : en-tête allégé — 22 octobre 2026

Retrait du sous-titre **par Maxxi Games · Le Kremlin-Bicêtre** dans l’en-tête partagé de la vitrine, avec une prop du composant de marque. Le logo RépaRapid, son nom accessible et le lien d’accueil sont conservés. La signature du pied de page et les tutoriels restent identiques ; le logo Maxxi Games et l’intitulé **L’atelier de réparation de** sont toujours présents dans la section d’accueil suivante. Aucun métier, API, donnée ou asset n’est modifié ; aucune relance de la suite métier pour ce changement visuel.

TypeScript, revue ciblée indépendante et build de **116 modules** réussis, avec **137 fichiers publics**, dont 123 pages de guides. Recette à **1280, 390 et 320 px** : zéro signature dans le header, une dans le footer, identité du magasin dans le hero et aucun débordement horizontal. Le serveur de recette utilise uniquement SQLite en mémoire.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et sept routes/actions privées 401. La suppression est vérifiée dans le navigateur sur le site publié, avec Maxxi Games dans le hero et la signature du footer conservés. Capture enregistrée hors dépôt. La base de recette reste inchangée ; serveur arrêté, onglet créé fermé et viewport réinitialisé. Aucune migration ni modification D1.

## Résultat précédent : devis après diagnostic, retour et rachat — 21 octobre 2026

Le domaine et les API Node/Worker couvrent publication/version, accord et refus, console HS avec ou sans rachat, retour gratuit/payant, déclaration de virement, confirmation magasin et suivi d’expédition. Le devis accepté est repris en facturation et en encaissement, indépendamment des coûts internes. Les anciens reçus sans proposition restent lisibles et annulables ; la création d’un nouveau reçu avant accord est refusée. Aucun faux paiement de réparation n’est créé pour les frais de retour ou le rachat.

Les tests vérifient l’idempotence, les prix 0/absents/invalides, les offres remplacées, la conservation du stock et des coûts/reçus, la validation des dates/états, l’impossibilité d’expédier avant réception du virement, les consentements non transférables à une autre console ou un autre client, les anciens éditeurs, sessions révoquées et écritures concurrentes. Les API testent origine/CSRF, allowlists strictes, propriétaire étranger, contextes d’ateliers réellement provisionnés avec IDs identiques, taille UTF-8 maximale et bornes de suivi. Le diagnostic technique, les notes et les coordonnées bancaires avant choix de retour restent absents de la projection client.

Recette sur **SQLite en mémoire**, un compte administrateur et un client fictifs, quatre dossiers : publication d’un devis de 89,90 €, acceptation confirmée et montant d’encaissement identique ; refus avec frais de 12,50 €, déclaration de virement sans validation automatique, confirmation magasin puis expédition avec suivi fictif ; rachat pour pièces de 25 € accepté et finalisé ; retour gratuit sans virement. La frise et les choix client reflètent les suites en attente, même après clôture technique du dossier. Aucun diagnostic interne visible dans le portail. Affichage client contrôlé à **1280, 390 et 320 px**, sans débordement. Le backoffice desktop conserve son identité RépaRapid. Capture client enregistrée hors dépôt.

Compilation finale : **116 modules**, **137 fichiers publics** dont 123 pages de guides, TypeScript et contrôles des sources/assets réussis. Le warning historique du bundle supérieur à 500 kB reste présent. **593 tests réussis (548 Node/domaine/API + 45 Cloudflare)**, aucun échec ni test ignoré. Les 36 scénarios de propositions API et les 25 nouveaux tests de propositions du domaine sont inclus dans cette suite.

Serveur de recette arrêté : les quatre dossiers ont uniquement les choix attendus (devis accepté, retour expédié, rachat finalisé, retour gratuit en préparation), un seul client fictif et aucun paiement de réparation créé. Aucun e-mail, virement, rachat ou envoi réel. Onglets créés fermés et viewport réinitialisé.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets identiques au build, coordonnées publiques 200, cinq routes privées et les deux nouvelles actions de diagnostic refusées anonymement en 401. Le bundle publié contient le nouveau parcours ; la page de connexion magasin est vérifiée dans le navigateur. Aucune migration ni modification des données D1 de production.

## Résultat précédent : nouvelle présentation des avis — 19 octobre 2026

Présentation de la troisième section : fond crème, citations plus lisibles, bouton Google rouge, étoiles/notes propres à chaque carte et auteurs en pied. Les trois textes, dates, auteurs et notes sont conservés ; aucun score global ou total n’est ajouté. Aucun changement d’API, règle métier ou asset autorisé ; pas de relance métier pour ce design.

TypeScript, revue indépendante et build de **112 modules** validés, avec **137 fichiers publics**. Recette à **1280, 390 et 320 px** : citations, trois notes individuelles accessibles, auteurs/dates, crédits, focus clavier et lien Google sécurisé contrôlés ; aucun débordement. Trois colonnes à 1024 px, une seule à 900 px. Contrastes ciblés vérifiés : étoiles 3,61:1, dates 5,19:1, source 4,85:1. Ordre hero/parcours/avis conservé. Les dossiers, clients et pièces de la base éphémère sont inchangés ; serveur arrêté.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et cinq API privées 401. La nouvelle présentation, les trois notes individuelles et la troisième place sont vérifiées sur le site publié. Capture enregistrée, onglet créé fermé et viewport réinitialisé ; aucune migration ni écriture D1.

## Résultat précédent : avis Google en troisième section — 19 octobre 2026

Déplacement de `GoogleReviews` juste après `HomeRepairJourney`, avant le bandeau de confiance. Le contenu des avis et leurs liens restent identiques ; aucun changement de données, API ou métier. Pas de nouvelle exécution métier pour ce changement d’ordre.

TypeScript, build de **112 modules** et revue ciblée validés, avec **137 fichiers publics**. Ordre vérifié dans le DOM : hero, parcours, avis Google, bandeau de confiance ; un seul bloc d’avis et trois cartes. Recette à 1280 et 390 px, contrôle de débordement à 320 px. Les deux dossiers, clients et pièces de la base éphémère restent inchangés ; serveur arrêté.

Publication vérifiée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et cinq API privées 401. L’ordre et l’unicité des avis sont confirmés sur le site publié. Capture enregistrée, onglet créé fermé, viewport réinitialisé ; aucune migration ni écriture D1.

## Résultat précédent : parcours simplifié — 19 octobre 2026

Textes et présentation de `HomeRepairJourney` allégés : trois schémas, numéro/titre réunis, un paragraphe par carte, seules les destinations talon/colis légendées, liens courts et une note commune. La section reste immédiatement après le hero. Aucun changement de métier, API, asset autorisé ou fiche imprimable ; pas de relance de la suite métier pour cette présentation.

TypeScript, revue indépendante et build final réussis : **112 modules**, huit sources publiques et **137 fichiers**, dont 123 pages de guides. Recette à **1280, 390 et 320 px** : trois schémas et trois paragraphes, une seule légende talon/colis, absence de débordement et flèches verticales sur mobile. Ordre hero/parcours/bandeau conservé ; ancre, focus, Tab et Entrée vers le formulaire, lien du compte vérifiés. Les deux dossiers, clients et pièces de la base en mémoire sont inchangés ; serveur arrêté. La suite métier/API n’est pas relancée pour cette présentation.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et cinq API privées 401. Le site publié confirme trois cartes courtes sans rôles ni résultats, juste après le hero. Capture enregistrée, onglet créé fermé et viewport réinitialisé. Aucune migration ni écriture D1.

## Résultat précédent : trois étapes illustrées sous le bloc principal — 19 octobre 2026

Le parcours public comprend trois cartes avec SVG décoratifs et consignes HTML : demande/compte, préparation/envoi, atelier/suivi/retrait. Il se trouve immédiatement après le hero. Les cartes passent de trois colonnes à une colonne à 900 px, avec flèches verticales. Le document imprimable, les règles métier, les API et la liste d’assets publics restent inchangés. La suite métier/API et les 32 tests des assets de la reprise précédente ne sont pas relancés pour cette présentation.

TypeScript, revue indépendante et build final réussis : **112 modules**, huit sources publiques et **137 fichiers**, dont 123 pages de guides. Recette sur SQLite en mémoire à **1280, 390 et 320 px** : trois schémas contenus, textes lisibles et absence de débordement. Trois colonnes confirmées à 1024 px, une seule à 900 px ; flèches verticales sur mobile. Ordre du DOM contrôlé : hero, parcours, bandeau de confiance, familles de consoles. Ancre directe, focus, Tab puis Entrée vers le formulaire et liens demande/compte vérifiés. Les deux dossiers, clients et pièces fictifs sont inchangés ; serveur arrêté.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build, API publique 200 et cinq API privées 401. La recette du site publié confirme les trois cartes, trois schémas et leur position juste après le hero. Capture enregistrée, onglet de recette fermé et viewport réinitialisé. Aucune migration ni écriture D1.

## Résultat précédent : identité Maxxi Games et photographies — 19 octobre 2026

L’accroche présente l’atelier de Maxxi Games avec son logo et la devanture en fond rouge transparent. La section **Votre console, notre établi** comprend la photo réelle du comptoir, l’identité du magasin et trois points sur le contact, la prise en charge et le suivi. Deux nouveaux JPEG sont autorisés par leur chemin exact, sans ouvrir les autres images.

**32 tests ciblés réussis** dans `tests/public-assets.test.mjs` : liste publique, garde des sources/build, réponses GET/HEAD Node et Worker, refus des fichiers inconnus et liens symboliques. Les deux photos sont incluses dans les cas permis et un JPEG non déclaré dans les refus. TypeScript et la compilation finale passent : **111 modules**, huit sources publiques et **137 fichiers**, dont 123 pages de guides. La suite métier complète n’est pas relancée pour cette présentation. Le warning de bundle supérieur à 500 kB demeure.

Recette finale sur SQLite **en mémoire**, sans écriture métier : **1280, 390 et 320 px** contrôlés. Logo Maxxi Games, voile de la devanture et fondu mobile, photo du comptoir chargée, trois points de service et crédit vérifiés. Aucun débordement horizontal ; les cartes restent contenues à 320 px. Le bouton de contact fait défiler jusqu’à la rubrique et lui donne le focus. La recherche Switch OLED puis le choix explicite ouvrent directement les pannes du bon modèle. Les 38 choix restent présents sans recherche.

Publication confirmée sur **100 % du trafic Cloudflare** : neuf assets conformes au build (dont les deux photos), API publique 200 et cinq API privées 401. L’accueil et la section magasin publiés ont été vérifiés. La base de recette reste inchangée, le serveur est arrêté, l’onglet créé est fermé et le viewport réinitialisé. Aucune migration ni écriture D1.

## Résultat précédent : recherche écrite et grille de consoles sur l’accueil — 19 octobre 2026

Le grand aperçu est retiré. Le choix des consoles est une grille toujours visible avec recherche texte et radios natifs ; les 38 identifiants du catalogue et le parcours vers les pannes restent inchangés. Aucun contrat API ni règle métier ne change ; la suite métier/API n’est pas relancée pour cette présentation.

TypeScript, revue indépendante et build final réussis : **111 modules**, six sources publiques autorisées, **135 fichiers** dont 123 pages de guides. Le dernier build prend en compte le focus unique autour de la recherche mobile et le bouton explicite « Voir toutes les consoles ». Le warning de bundle supérieur à 500 kB demeure.

Recette à **1280, 390 et 320 px** : grand aperçu absent, 38 illustrations sans identifiants dupliqués, deux colonnes lisibles, aucun débordement horizontal ni illustration hors de son cadre. La recherche propose quatre PS5 pour « PS5 » ou « ps 5 », une Switch OLED, une Xbox Series X (sans Series S), une Series S et les trois Sega malgré la saisie accentuée « SÉGA ». Une saisie sans correspondance propose effacement/retour au catalogue et Autre console.

Aucun choix initial ni sélection implicite lors de la saisie ou d’Entrée. Entrée place le focus dans les radios ; les flèches changent le choix natif et font défiler la grille jusqu’au dernier modèle. Un choix masqué par le filtre reste annoncé dans le récapitulatif ; « Changer » réinitialise le choix et la recherche. La soumission vide affiche l’erreur et remet le focus dans la recherche. Switch ouvre directement les pannes ; Autre garde l’étape de saisie libre. À 320 px, le champ conserve une taille de 16 px et un seul cadre de focus ; retour aux 38 choix confirmé après « Voir toutes les consoles ».

Deux bases SQLite en mémoire, avec données fictives, restent inchangées : aucun compte ou dossier créé par cette recette, clients et pièces préservés. Serveurs arrêtés et viewport réinitialisé. Les vérifications de publication sont consignées séparément.

Publication confirmée sur **100 % du trafic Cloudflare** : sept assets conformes au build, API publique 200 et cinq API privées 401. L’accueil publié confirme l’absence de grand aperçu, les 38 choix et le filtrage Switch avec sélection explicite. Onglets de recette fermés ; aucune migration ni écriture D1.

## Résultat précédent : vue Liste des demandes du site — 19 octobre 2026

Présentation dans `website-requests.tsx/.css` : vue **Liste** par défaut et bascule **Liste / Cartes**. Recherche, filtres, tri, compteurs, transitions et confirmations réutilisés ; aucun changement de contrat API, domaine ou données de production. La suite métier/API n’est pas relancée pour cette évolution de présentation.

TypeScript et build final réussis : **111 modules**, six sources publiques et **135 fichiers**, dont 123 pages de guides. Un second build prend en compte l’ajustement de largeur à 960 px minimum et le libellé accessible des pannes longues. Le warning de bundle supérieur à 500 kB demeure.

Recette sur SQLite **en mémoire**, notifications désactivées : onze dossiers fictifs, dont dix demandes publiques et un dossier classique exclu du listing. Liste par défaut, six colonnes, bascule sans perdre recherche/filtre/tri, tris chronologiques, résultat vide puis réinitialisation vérifiés. Le texte complet de la panne longue se déplie au clavier. Le bouton du dossier ouvre bien la bonne référence et le retour retrouve la liste. Les dossiers irréparable/abandonné restent sans action rapide de progression.

Annulation puis confirmation de réception sur un dossier et confirmation « prête à récupérer » sur un autre, suivies d’un rechargement pour vérifier la persistance. Les onze dossiers restent présents ; seuls les deux dossiers et leurs consoles liés à ces actions attendues sont modifiés. Clients et pièces restent inchangés. Aucun e-mail réel ni donnée fictive transférée en production.

**1280, 390 et 320 px effectivement contrôlés** sur le bundle final : à 1280 px les six colonnes sont visibles sans défilement horizontal ; à 390/320 px seul le tableau défile, y compris au clavier, sans débordement du document. Compte fictif déconnecté, tableau privé retiré, onglet fermé, viewport réinitialisé et serveur arrêté. Les captures contiennent uniquement des demandes fictives.

Publication confirmée sur **100 % du trafic Cloudflare** : sept assets identiques au build, API publique 200 et cinq API privées 401. Aucune migration ni écriture D1.

## Résultat précédent : frise horizontale et choix direct de console — 15 octobre 2026

Retouche de présentation dans `client-portal.*`, `public-home.*` et `home-console-select.*`. La frise pleine largeur précède les deux panneaux du dossier. L’accueil propose directement les 38 consoles illustrées dans un seul sélecteur, sans marque obligatoire. Aucun contrat API, règle métier, document imprimable ou stockage ne change.

`npm run typecheck`, `npm run build` et `git diff --check` réussis. Le build final transforme **111 modules** et valide six sources publiques puis **135 fichiers** (dont les 123 pages de guides). Le warning de bundle supérieur à 500 kB demeure. La suite métier/API n’a pas été relancée pour ces changements de présentation ; les résultats antérieurs restent datés ci-dessous.

Recette finale répétée sur SQLite **en mémoire**, avec un compte et neuf dossiers fictifs, notifications désactivées : les neuf états, dont l’attente de pièces (sept jalons), prêt à récupérer, irréparable, abandonné et vérifications d’un dossier classique (cinq jalons). Une seule frise précède les panneaux ; aucun doublon ne reste dans les consignes. Les clôtures affichent un message sans fausse progression. `aria-current`, étapes passées/futures et zéro/absence de montant sont conservés.

**1280, 390 et 320 px effectivement contrôlés** sur le suivi : document sans débordement horizontal, frise seule défilable, dernier jalon visible à l’ouverture et après passage de 1280 à 390 puis 320 px. Le dernier contrôle de redimensionnement a été répété après rechargement du bundle final, avec une position de défilement de 600 px à 320 px et le jalon actuel entièrement visible.

Accueil : champ unique actif dès l’ouverture, **38 choix et 38 illustrations**, validation vide ramenant le focus au sélecteur, sélection Switch ouvrant directement les pannes, End/Entrée vers Autre console puis saisie libre. La recherche clavier « switch » sélectionne Nintendo Switch. Menu contenu à 320 px et sélection illustrée lisible à 390 px ; aucun débordement du document. Les captures ne contiennent que des données fictives.

Compte fictif déconnecté, panneaux privés retirés, viewport réinitialisé, onglets de recette fermés et serveur temporaire arrêté. Les dix dossiers existants, les clients et les pièces de la base en mémoire restent inchangés.

Publication confirmée sur **100 % du trafic Cloudflare** : sept assets conformes au build, API publique 200 et cinq API privées 401. Recette publique de l’accueil : un seul champ « Votre console », 38 choix et 38 illustrations, sélection Switch conservée avec aperçu. Aucune migration ni écriture D1.

## Résultat précédent : menus illustrés et schéma d’envoi

Évolution de présentation uniquement : schéma en quatre étapes dans le suivi client, logos dans le choix de marque, miniatures partagées des consoles dans le choix du modèle et chevrons des listes natives espacés de 15 px du bord. Le document imprimable, les contrats API, le domaine et les données ne changent pas ; les 129 tests ci-dessous restent rattachés à la reprise précédente, sans nouvelle exécution métier pour cette retouche.

TypeScript et build réussis : **111 modules**, six sources publiques autorisées et **135 fichiers**, dont 123 pages HTML de guides. Les quatre logos proviennent des sites officiels ; les imports Vite `?inline` les intègrent au bundle sans nouvel accès externe ni extension de la liste d’assets publics.

Recette sur SQLite en mémoire, uniquement avec comptes/dossiers fictifs : cinq marques et **38 modèles illustrés** (Sony 12, Nintendo 16, Microsoft 6, Sega 3, Autre 1), quatre logos chargés, champs initialement vides et modèle désactivé avant la marque. Les erreurs requises placent le focus sur le choix manquant ; changer de marque efface le modèle. Flèches, Home/End, Entrée, Échap, Tab, recherche par lettre et fermeture extérieure vérifiés. Le menu Sony défile jusqu’à PS Vita ; ses SVG restent dans leur cadre, sans identifiant dupliqué. Switch ouvre directement l’étape panne ; Autre ouvre le choix/saisie du modèle.

**1280, 390 et 320 px effectivement observés** : menus et suivi sans débordement horizontal, quatre cartes du schéma contenues avec texte lisible et destinations distinctes. À 320 px, le dernier modèle du menu est visible après ouverture et défilement au clavier. Inventaire du magasin vérifié à 1280 et 320 px : ses quatre listes ont un chevron à 15 px et une réserve texte de 42 px. Après déconnexion, nom client et panneaux privés disparaissent. Le document imprimable et son CSS sont strictement inchangés ; aucune nouvelle ouverture du dialogue d’impression.

La recette ne crée ni demande ni donnée métier ; les clients, dossiers et pièces de la base en mémoire restent inchangés. Sessions fictives déconnectées, serveur arrêté et viewport réinitialisé.

Publication confirmée à **100 % du trafic Cloudflare** : sept assets identiques au build, API publique 200 et cinq API privées 401. L’accueil publié charge les quatre logos intégrés et les douze miniatures Sony. Le premier contrôle HTML a précédé la propagation ; le contrôle complet est réussi après confirmation de la nouvelle version servie. Aucune migration ni écriture D1.

## Résultat précédent : sélection d’accueil, suivi client et fiche à découper

**129 tests ciblés réussis**, sans échec ni test ignoré : domaine/demandes de réparation, API Node/Worker, accès client et sessions. TypeScript et build final réussis : **102 modules**, six sources publiques autorisées, **135 fichiers**, dont 123 pages de guides. Une seconde compilation finale prend en compte la cohérence des instructions de découpe sur l’accueil et à la confirmation. Les 531 tests complets plus anciens restent rattachés à la reprise des forfaits.

Recette sur SQLite en mémoire : accueil sans marque/modèle par défaut, validation des champs requis, sélection Switch puis accès direct aux pannes, retour au modèle, compte client existant et création de REP-011. Le dossier créé est automatiquement sélectionné et reste sans montant supposé. Les neuf autres dossiers du client vérifient choix par référence, actualisation gardant la sélection, zéro explicite, tarif réel saisi, prêt à récupérer et clôture irréparable. Aucun filtre/recherche/tri/bascule mosaïque ; réparation à gauche et process à droite à 1280 px. Les marqueurs internes et le dossier de l’autre propriétaire restent absents.

**390 et 320 px effectivement observés** : les deux panneaux sont empilés, sans débordement horizontal ; le formulaire d’accueil est également vérifié à 320 px. « Autre console » demande le modèle libre ; une query modèle invalide ne présélectionne rien ; l’ancien filtre de marque Sony garde ses douze modèles. Le compte sans dossier affiche son action de première demande. Après déconnexion, aucun panneau privé, fiche ou nom client ne reste affiché.

Fiche : talon et partie atelier identifiés, schéma lisible, ligne de découpe, absence de données internes et pas de copie d’impression hors impression. Une deuxième base avec adresse non confirmée et champs longs vérifie avertissement, bouton d’impression désactivé, présence de la totalité des symptômes/accessoires/adresse et défilement jusqu’au pied du document sans débordement. La première base ne change que par l’ajout attendu d’une console/demande ; les dossiers et clients préexistants et le stock restent inchangés. La deuxième base reste inchangée.

**Limite de recette PDF :** l’impression native a été déclenchée après revalidation. L’accès à l’application Codex est refusé par l’outil de contrôle natif ; aucun PDF n’a été enregistré ni rendu en PNG. Le dialogue d’impression a bloqué l’exécution JavaScript de l’onglet de recette ; l’onglet créé pour ce test a été fermé et la recette reprise dans un nouvel onglet. Le document et ses champs longs sont vérifiés à l’écran ; ne pas affirmer un nombre de pages A4 ou un export PDF visuellement validé.

Le cas courant d’un client avec un seul dossier a aussi été vérifié : pas de sélecteur supplémentaire, split direct et aucune écriture métier. Les trois serveurs temporaires sont arrêtés, les onglets créés sont fermés et le viewport du navigateur est réinitialisé.

Publication vérifiée sur **100 % du trafic Cloudflare** : sept assets principaux identiques au build, API publique 200 et cinq API privées 401, 123 pages de guides conformes et 140 contrôles SEO réussis. L’accueil publié confirme les champs initialement vides, le choix Sony/PS5 et les instructions de découpe actualisées. Aucun client, console, compte ou tarif fictif transféré en production ; aucune migration ni écriture D1.

## Résultat précédent : illustrations des consoles et accroche

Retouche visuelle du SVG partagé : matériaux, reflets des écrans, relief des commandes, ombres de contact et détails de surfaces. Nouvelle accroche : **« Une seconde vie pour votre console. »**. Les **14 tests de correspondance et apparence des consoles** ont été réexécutés avec succès ; les 531 tests métier/API précédents ne sont pas relancés pour cette retouche. Aucun changement de contrat serveur ou migration D1.

TypeScript et build final réussis : **100 modules**, six sources publiques autorisées, **135 fichiers de build**, dont 123 pages HTML de guides. La revue indépendante a signalé deux traits de châssis qui passaient sur les manettes Xbox One et PS3 ; ils ont été raccourcis avant ce build final. Deux builds intermédiaires ont été interrompus pour intégrer ces corrections.

Recette Node à **1280 px** dans une base en mémoire contenant 38 consoles fictives : accroche d’accueil confirmée, nouvelles surfaces du hero et cartes Sony inspectées, **38 SVG du formulaire et 38 SVG partagés de l’inventaire contenus dans leurs cadres**, aucun débordement horizontal. Aucun identifiant SVG dupliqué ni référence de gradient/clip manquante sur ces deux vues. Le Store est strictement inchangé, le serveur arrêté et l’onglet temporaire fermé. Aucune nouvelle vérification à 390/320 px n’est affirmée ; les cadres et media queries restent inchangés.

Le premier contrôle de fermeture de la fixture arrivait après la fermeture automatique de SQLite. La fixture a été corrigée avec une connexion explicitement fournie à l’application, puis la recette accueil/formulaire/inventaire répétée sur une nouvelle base fictive ; le contrôle final confirme le Store inchangé et le serveur fermé.

Publication vérifiée sur **100 % du trafic Cloudflare** : sept assets principaux identiques au build, 123 pages de guides conformes et 140 contrôles SEO réussis, API publique 200 et cinq API privées 401. L’accueil en ligne confirme la nouvelle accroche, l’absence de l’ancienne et les nouveaux détails SVG. Aucun compte, tarif ou console fictive transféré en production ; aucune migration ou écriture D1.

## Résultat précédent : onglet Forfaits de réparation

Déplacement visuel vers `#/repair-packages`, ajout dans la navigation et retrait des réglages. Menu et accès direct réservés au magasin principal ; connexion administrateur conservée. L’éditeur, le contrat serveur et le domaine des forfaits sont réutilisés. La suite de 531 tests ci-dessous reste celle de l’évolution métier précédente ; ce déplacement ne la relance pas.

TypeScript et build réussis : **99 modules**, six sources publiques autorisées et **135 fichiers de build**, dont 123 pages de guides. Une erreur d’import de `PageHeader` a été corrigée avant cette compilation finale.

Recette Node en mémoire à **1280 px**, uniquement avec administrateur et forfaits fictifs : accès direct anonyme → connexion → onglet dédié, état actif/titre/fil d’Ariane, ajout et sauvegarde confirmée, rechargement retrouvant six forfaits, réouverture en modification, disposition côte à côte et absence de débordement horizontal. Le panneau n’apparaît plus dans les réglages. Les collections clients, consoles, réparations et pièces restent inchangées ; le serveur est arrêté et l’onglet temporaire fermé. Les gardes rôle/atelier ont été relues indépendamment ; aucune nouvelle recette d’un atelier secondaire ni vérification à 390/320 px n’est affirmée.

Publication vérifiée sur **100 % du trafic Cloudflare** : les sept assets principaux sont identiques au build, l’API publique répond en HTTP 200 et les cinq API privées contrôlées refusent les accès anonymes en HTTP 401. Aucun tarif de recette, migration ou import D1.

## Résultat précédent : forfaits de réparation

**531 tests réussis (486 Node/domaine/API + 45 Cloudflare)**, aucun échec, annulation ou test ignoré. TypeScript et build final réussis : **98 modules**, six sources publiques autorisées, **135 fichiers de build**, dont 123 pages de guides. Les nouveaux tests vérifient publication/masquage et projection explicite, modèles/symptômes et champs valides, zéro et décimales 0.29/79.99, rejet de 1.005, persistance et ancienne sauvegarde, omission d’un ancien éditeur, effacement explicite, isolation et refus des montants/références forgés dans les POST. La création reste sans coût, diagnostic ou paiement dérivé du forfait.

Deux fixtures multi-atelier ont été ajustées après un premier passage à 484/486 : elles installaient leur grille avant un provisionnement qui exige un atelier initial vide. La grille fictive est désormais ajoutée après cette création ; la garde de production est conservée. La suite complète ci-dessus a été relancée ensuite.

Recette Node en mémoire à **1280 px**, avec prix fictifs explicitement étiquetés : PS5 et port HDMI → offre précise ; surchauffe → prix « à partir de » ; deux pannes → offres individuelles sans total automatique ; PS5 Digital sans grille → montant à confirmer ; Switch et joystick → zéro explicite, maintenu à l’étape compte. Le forfait masqué et le tarif PS4 ne sont pas exposés à cette sélection. Aucun dossier client ou paiement créé par la recette.

Compte administrateur fictif : masquage d’une offre, création/publication d’une nouvelle à 0.29 €, rechargement confirmant la persistance, changement de modèle vidant le symptôme et montant publié actualisé dans le formulaire. Les collections **clients, consoles, réparations et pièces restent inchangées** ; seule la grille fictive et son historique sont modifiés. Une deuxième base vide confirme montant/mode vides, publication désactivée et formulaire prêt. Aucun débordement horizontal observé ; les limites de viewport mobile du navigateur documentées précédemment restent applicables.

**Grille commerciale manquante :** les pages du magasin consultées proposent des demandes de devis et aucun montant public chiffré. La grille réelle a été demandée ; la production ne reçoit aucun tarif fictif ou prix par défaut. Les montants seront renseignés par le magasin ou à réception de sa grille. Aucune migration SQL, import, reset de production ou modification de données clients.

Publication à **100 % du trafic Cloudflare**, sans migration ni écriture D1 : sept assets principaux conformes au build, 123 pages HTML conformes et 140 contrôles SEO réussis. GET `/api/public/repair-intake` renvoie HTTP 200 avec exactement `shop` et `repairPackages` ; la grille publique est vide tant que les tarifs réels ne sont pas renseignés. Les cinq API privées contrôlées renvoient HTTP 401 sans données privées. Les deux serveurs de recette sont arrêtés et les onglets temporaires sont fermés.

## Dernier ajustement visuel : « par Maxxi Games »

Le mot « par » précède le logo sur une même ligne, dans l’en-tête et le pied de page de l’accueil et des tutoriels. TypeScript et le build final réussissent : 94 modules, six sources publiques et 135 fichiers, dont 123 pages de guides. Recette Node en mémoire à 1280 px : texte placé avant l’image, logo chargé et aucun débordement, accueil et catalogue contrôlés. Serveur arrêté avec Store inchangé. La signature est aussi vérifiée sur l’accueil publié.

Publication à 100 % du trafic Cloudflare : 123 pages conformes au build et 140 contrôles SEO réussis ; sept assets principaux conformes, API publique 200 et cinq API privées 401. Aucune modification D1. Cet ajustement de texte et CSS n’a pas relancé la suite métier ; les 523 tests ci-dessous restent le résultat de la reprise précédente.

## Résultat de la reprise précédente : 120 tutoriels et logo Maxxi Games

**523 tests réussis (478 Node/domaine/API + 45 Cloudflare)**, aucun échec, test annulé ou ignoré. Après les deux dernières précisions éditoriales Steam Deck, les **13 tests de guides** et TypeScript ont été réexécutés avec succès. Le build final de **94 modules** réussit en 1 min 26 s : **six sources publiques autorisées**, **135 fichiers de build**, dont **123 pages HTML de guides**, les deux ressources SEO et le petit script de recherche. Les dernières précisions sont présentes dans le HTML final ; le contrôle des espaces du diff est réussi.

Recette sur un serveur Node temporaire en mémoire : catalogue de 120 cartes/SVG, catégorie consoles de 72 articles et catégorie smartphones de 48 ; aucun débordement horizontal ni SVG hors cadre à la largeur effectivement observée de **1280 px**. Aucun identifiant de gradient dupliqué. Recherche Samsung : 10 résultats ; « écran » et « ecran » : 18 chacun ; « iPhone batterie » : 5 ; requête sans résultat : zéro et message visible. Effacer rétablit 120 cartes et le focus sur le champ. Le lien de famille iPhone efface le filtre et rejoint la bonne ancre. Articles iPhone 13 et Pixel 7 : deux FAQ, CTA contact, aucun script externe ni débordement ; retour au contact de l’accueil fonctionnel. Accueil : logo Maxxi Games chargé, trois teasers et compteur de 120 guides. Aucun formulaire de contact envoyé.

Les réglages du viewport du navigateur intégré ont été demandés à 390 et 320 px, mais la surface de recette est restée à 1280 × 720. **Cette reprise ne revendique donc pas une nouvelle recette réelle à ces largeurs mobiles** ; les vérifications mobiles documentées pour la version précédente restent historiques. Les styles conservent leurs règles responsive, mais ce constat n’équivaut pas à une validation visuelle sur téléphone. Cette recette vérifie les pages ; elle n’a pas réalisé les réparations physiques décrites.

Onglets temporaires fermés, viewport rétabli et serveur arrêté avec **Store strictement inchangé**. Aucun compte, dossier, paiement, e-mail, import, export, reset ou écriture de données de production.

Publication vérifiée sur **100 % du trafic Cloudflare** : **123 pages HTML** et les fichiers robots/sitemap identiques au build par SHA-256, ainsi que le script de recherche. **140 contrôles SEO réussis** : pages/canonical, articles sans bundle applicatif, script sur les trois catalogues seulement, huit alias connus 308, cinq chemins inconnus/de sources 404, HEAD 200 sans corps et hash du script. Les **sept assets principaux**, incluant le nouveau logo Maxxi Games, sont conformes ; API publique 200 et cinq API privées 401. Contrôle complémentaire : quatre API privées 401 avec `no-store`, et 18 GET/HEAD privés 404 avec `no-store`. Aucune migration, écriture D1 ou modification DNS.

Périmètre : 96 nouveaux articles, 120 au total (72 consoles/manettes, 48 smartphones), deux catégories, recherche progressive autonome et logo Maxxi Games dans la signature publique. Aucun changement de règle métier ou de schéma D1. Les tests utilisent des bases temporaires et des coordonnées fictives.

La suite contrôle l’égalité des 120 slugs avec les articles, leurs métadonnées et sections, les 240 exemples/FAQ, le rendu sans bundle applicatif, les catégories de 72/48 articles, le petit script autonome et les 124 URL du sitemap. Les tests Node/Worker vérifient GET/HEAD, alias 308, chemins inconnus refusés, frontières entre fichiers sources et générés, liens symboliques et disponibilité du nouveau PNG de marque.

## Résultat de la première version : 24 tutoriels et retrait du Journal

Le **13 octobre 2026**, la reprise **24 tutoriels DIY et retrait du Journal d’activité** a passé la suite intégrée : **522 tests réussis (477 Node/domaine/API + 45 Cloudflare)**, aucun échec, test annulé ou ignoré. Le contrôle des espaces du diff est réussi. TypeScript et le build Vite final ont réussi avec **88 modules**, cinq sources publiques autorisées et **35 fichiers de build**, dont les 25 pages HTML des guides, `robots.txt` et `sitemap.xml`. La recette locale finale est réussie. La publication est **vérifiée sur 100 % du trafic Cloudflare**, avec 25 pages et fichiers SEO conformes au build et **37 contrôles SEO réussis** ; les détails figurent ci-dessous.

## Résultat automatisé de la reprise précédente

Le **13 octobre 2026**, la suite intégrée finale a passé **510 tests (465 Node/domaine/API + 45 Cloudflare)**, sans échec ni test ignoré. La série ciblée de confidentialité a passé **38 tests** et celle d’apparence **14 tests**. TypeScript et le build final Vite ont réussi avec **87 modules** ; cinq fichiers sources publics et huit fichiers de build sont autorisés. La recette et la publication du durcissement, de la suppression locale et des ajustements d’interface sont vérifiées et détaillées ci-dessous.

La reprise précédente **Demandes du site et Contactez-nous**, le **13 octobre 2026**, avait passé **476 tests (431 Node/domaine/API + 45 Cloudflare)**. Deux nouveaux tests Node et Worker couvraient la réception et la clôture ; son build de 87 modules, sa recette et sa publication restent des résultats historiques de cette étape. Le projet exige Node 22.16 ou supérieur.

Le résultat précédent du **12 octobre 2026**, **474 tests (429 Node/domaine/API + 45 Cloudflare)** avec Node 24.19.0, reste historique. Il précédait les reprises visuelles successives du logo, des engagements et de la gestion ; ces évolutions avaient été vérifiées par build et recette sans nouvelle exécution de la suite métier.

Ce résultat est daté. Les anciens chiffres de 52 tests décrivaient l’ajout initial de l’authentification et ne représentaient plus la suite actuelle.

~~~sh
npm test
npm run typecheck
npm run build
~~~

npm test compile les modules métier puis exécute les tests listés dans package.json. Le build effectue aussi le contrôle TypeScript avant Vite. L’avertissement Vite de taille du bundle supérieur à 500 kB n’est pas un échec.

## Couverture principale

| Groupe | Fichiers |
| --- | --- |
| Étapes, stock, temps, coûts, paiements, revenus terminés/théoriques, suppression, migration | tests/domain.test.cjs |
| Pièces clients et disponibilité | tests/client-part-requests.test.cjs |
| Périodes financières, calendrier Paris, encaissements et gain | tests/finance-domain.test.mjs |
| Factures simple/complète, propriété, coûts, TVA, dates et projection | tests/invoice-domain.test.mjs |
| Authentification, cookies, CSRF, limites, transactions et sessions | tests/auth.test.mjs |
| Accès clients, projections et révocation sur les deux hôtes | tests/client-access.test.mjs |
| Catalogue de consoles, suggestions de panne, admission en attente d’envoi et transitions | tests/repair-intake-domain.test.cjs |
| Compte et demande atomiques, fiche filtrée, parcours réception/clôture, CSRF, isolation, idempotence, révocation et conflits sur les deux hôtes | tests/repair-intake-api.test.mjs |
| Premier administrateur Cloudflare : cible dédiée, refus hors terminal, INSERT sans remplacement et aide sûre | tests/cloudflare-admin-create.test.mjs |
| Notifications, dépôt, destinataires, idempotence et reprises | tests/repair-notifications.test.mjs, tests/notification-delivery.test.mjs, tests/notifications-api.test.mjs |
| Vie des sessions navigateur et réponses tardives | tests/api-session.test.mjs |
| Inscriptions et ateliers isolés | tests/registration-requests.test.mjs, tests/workshop-scope.test.mjs, tests/saas-api.test.mjs |
| Silhouettes et couleurs | tests/console-appearance.test.mjs |
| En-têtes et limites de réponses | tests/response-security.test.mjs |
| Liste publique de fichiers, chemins, contrôle des sources/builds et fichiers interdits | tests/public-assets.test.mjs |
| 24 tutoriels, manifeste, HTML complet, métadonnées, sitemap, garde source/build, GET/HEAD, alias 308 et refus des pages inconnues Node/Worker | tests/repair-guides.test.mjs |
| Worker/D1, fragments atomiques et sécurité | tests/cloudflare-worker.test.mjs, tests/cloudflare-database.test.mjs, tests/cloudflare-security.test.mjs |

Les identifiants fixes sont exclusivement des fixtures. Les tests utilisent des bases isolées et des transports e-mail simulés ; ils ne créent pas de comptes dans l’atelier réel et n’envoient pas de message client réel.

## Validation des tutoriels et du retrait du Journal d’activité

La suite de tutoriels vérifie le manifeste de **24 slugs distincts**, sa correspondance avec les contenus et les fichiers publics exacts, les titres et descriptions uniques, les sections complètes et les liens internes. Le rendu doit contenir un seul H1, le canonical attendu, Open Graph, la date éditoriale du **13 octobre 2026**, l’auteur **RépaRapid · Maxxi Games**, `Article`/`BreadcrumbList` et `CollectionPage` sur le catalogue. Les FAQ doivent être visibles sans schéma `FAQPage` ; les articles ne chargent pas le bundle JavaScript de l’application.

Les vérifications Node et Worker couvrent GET/HEAD des **25 pages HTML** et des fichiers SEO avec MIME et `nosniff`, HEAD sans corps, les variantes connues sans slash final ou avec `index.html` redirigées en **308**, les méthodes refusées et les chemins inconnus en **404**. Elles contrôlent aussi les liens symboliques, les fichiers et dossiers non autorisés, et le refus de copier les guides ou fichiers SEO dans `public/`. Le générateur doit refuser un lien symbolique avant l’écriture, produire toutes les pages déclarées et le contrôle final doit détecter une page manquante.

Le sitemap doit contenir **26 URL canoniques** du domaine actuel : accueil, catalogue et 24 articles, sans API, route hash ou domaine WordPress. `robots.txt` doit annoncer ce sitemap et exclure `/api/` de l’exploration. Les contrôles de sécurité de fichiers publics et les autorisations API restent requis ; un fichier robots n’autorise ni ne protège une lecture privée.

Commandes de validation sur les sources :

~~~sh
npm test
npm run typecheck
npm run build
~~~

Le build contrôle `public/` avant Vite, rend les **25 pages** après Vite avec `scripts/generate-repair-guides.mjs`, puis vérifie la présence de tous les fichiers générés et la liste publique. Aucun HTML de tutoriel n’est à écrire directement dans `public/` ou `dist/`.

Pour consulter le résultat localement, utiliser `npm run build` puis `npm start`, ou servir le `dist/` obtenu depuis un serveur Node temporaire de recette. Reconstruire après toute modification du contenu. Le serveur Vite de développement ne génère pas les pages statiques des guides à la volée.

Recette finale réalisée sur un serveur Node temporaire en mémoire avec des données fictives :

- Catalogue à **1280, 390 et 320 px** : **24 cartes et 24 SVG** entiers, texte contenu et aucun débordement horizontal. Accueil aux mêmes largeurs : trois teasers, liens **Tutoriels** de l’en-tête et du pied de page, illustrations dans leurs cadres.
- Articles PS5 et Steam Deck à **1280 et 320 px**, article Switch à **320 px** : sommaire fonctionnel, FAQ native ouverte, deux exemples et deux FAQ, sans script JavaScript applicatif. Le contenu des 24 articles est aussi vérifié par les tests de rendu.
- CTA Steam Deck ouvrant le formulaire avec filtre **Autre** et choix **Autre console**. Liens de compte et de formulaire partant de la racine de l’application.
- Connexion d’un administrateur fictif : huit rubriques, **Journal d’activité** absent, dashboard sans son lien **Voir tout**, aucun lien vers `#/activity`, ancienne route affichant une page inexistante. **Inscriptions** reste absent. Inventaire avec onze illustrations communes et un repli.
- Déconnexion retirant les vues privées, **Store serveur strictement inchangé** et serveur temporaire arrêté. Aucun export, import, reset, paiement, e-mail ou écriture de données de production.

Après une publication autorisée avec la configuration privée de cette installation, comparer les **25 pages**, les bundles, les assets de marque, `robots.txt` et `sitemap.xml` servis au build validé. Vérifier les canonical, GET/HEAD et alias 308, les chemins de guides inconnus en 404, l’API publique et les refus anonymes des routes privées. La configuration Cloudflare doit laisser `html_handling` et `not_found_handling` à `none` pour conserver le routage décidé par le Worker. Aucun import, reset ou migration D1 n’est nécessaire.

Publication finale vérifiée le **13 octobre 2026** sur **100 % du trafic Cloudflare** :

- **25 pages HTML** du catalogue et des 24 articles en HTTP 200, avec SHA-256 identiques au build final ; `robots.txt` et `sitemap.xml` également conformes.
- **37 contrôles SEO réussis** : pages et canonical, absence de bundle applicatif, quatre redirections connues en HTTP 308, cinq chemins inconnus ou de sources en HTTP 404, HEAD en HTTP 200 sans corps.
- Six assets principaux **HTML, JavaScript, CSS, logo, police et licence** conformes au build par SHA-256 ; API publique en HTTP 200 et cinq routes privées en HTTP 401.
- Contrôle complémentaire de confidentialité : quatre API privées en HTTP 401 avec `no-store`, et **18 GET/HEAD** de fichiers privés en HTTP 404 avec `no-store`.
- Aucune migration, écriture de données de production ou modification DNS.

**Limites :** ces vérifications confirment la présence du contenu et le socle technique du référencement. Elles ne prouvent aucune indexation ni position Google ; la Search Console n’a pas été consultée. Le WordPress et le DNS de **reparapid.fr** restent inchangés, avec canonical sur **https://reparapid.aldeguer-remi.workers.dev**. La validation de 510 tests ci-dessus reste historique.

## Recette RépaRapid : vitrine, demande et fiche d’envoi

Recette dans le navigateur intégré avec serveur temporaire et coordonnées entièrement fictives :

- Accueil et formulaire de réparation contrôlés sur ordinateur et aux largeurs mobiles **390 px** et **320 px**, avec navigation, choix de console et suggestions de panne lisibles.
- Création d’un compte client fictif et de sa première demande ; redirection vers l’espace client, statut **En attente d’envoi** et accès à la fiche récapitulative.
- Deuxième demande enregistrée depuis le même compte ; les deux consoles et dossiers apparaissent dans le suivi du propriétaire.
- Passage d’un dossier à **Réception** dans la gestion du magasin ; emplacement corrigé à **À l’atelier**, suivi client actualisé et fiche d’envoi toujours disponible.
- Fiche contrôlée avec référence, console, symptômes, accessoires, coordonnées client et adresse du magasin. Aucune note interne, photo privée ou donnée d’un autre client dans le document.
- Commande d’impression déclenchée et ouverture du dialogue du navigateur constatée. Aucun PDF n’a été enregistré et aucune impression physique n’a été effectuée pendant cette recette.
- Déconnexion retirant les données privées ; panneau admin **Vitrine Reparapid et adresse d’envoi** présent avec les coordonnées publiques préremplies.

Les tests automatisés vérifient les refus d’origine et de CSRF, les champs de prix/statut/propriétaire forgés, les limites de corps et tentatives, le refus d’une session d’un autre atelier et les collisions de compte. Ils prouvent aussi le retour au même dossier après un double enregistrement, les gardes de session/révision au commit et l’annulation atomique d’une création échouée. Une ancienne fiche client portant le même e-mail reste séparée : l’inscription crée une nouvelle identité et ne récupère jamais ses données.

Le premier compte administrateur réel de production a été créé et vérifié le **13 octobre 2026**, séparément des tests. Les tests de `cloudflare:admin:create` utilisent une base en mémoire et des valeurs synthétiques ; ils n’initialisent pas la production et ne réinitialisent aucun compte. La commande reste disponible pour une autre installation D1 sans administrateur.

## Recette visuelle : logo original et direction RépaRapid

- Logo repris sans retouche depuis l’[asset WordPress/CDN RépaRapid](https://i0.wp.com/reparapid.fr/wp-content/uploads/2023/03/Sans-titre-2.png?fit=300%2C300&ssl=1) dans `public/reparapid-logo-original.webp`. SHA-256 source = copie : `5c592b863b669335922a51c76171eff93ed948747b0e93582b9aafc1785c8418`.
- Logo présent sur la vitrine, le portail client principal, la fiche récapitulative et le favicon.
- En-tête et pied de page noirs, hero rouge `#a32720`, accents `#b21414`, motifs géométriques CSS ; titres et navigation avec Oxanium auto-hébergée, licence conservée.
- Accueil contrôlé à **1280 px** et **320 px**, sans débordement horizontal ; formulaire de réparation accessible.

Les règles métier et les API n’ont pas changé. Aucun nouveau compte de production, changement DNS ou écriture D1 n’a été effectué pour cette recette. TypeScript et le build Vite ont réussi (**80 modules**) ; la version Cloudflare est active à 100 % et les hashes du HTML, des bundles, du logo et de la police servis correspondent au build validé. Le résultat précédent de **474 tests** reste daté et n’est pas présenté comme une nouvelle exécution.

Favicon : PNG original 300 × 300 déclaré dans le HTML, compilation validée et HTML/PNG servis identiques au build. Recette Node temporaire en mémoire : PNG/WebP/TTF en GET et HEAD 200 avec MIME correct, octets GET identiques, HEAD sans corps, `nosniff` conservé et `/api/store` anonyme 401. Aucun test de production avec données clients ; aucune nouvelle exécution de la suite métier.

## Évolution du 13 octobre : engagements, avis et illustrations

Périmètre de cette reprise :

- **Nos engagements** : contenu reformulé depuis [reparapid.fr](https://reparapid.fr/), avec les exceptions de délai et d’ouverture ; distinction entre intervention à l’atelier et acheminement du colis.
- **Avis Google** : trois courts extraits vérifiés dans le widget public Trustindex du site d’origine, avec auteurs, dates et notes individuelles. Source visible et accès aux avis complets via la fiche Google Maps ; aucun agrégat ou compteur, aucune synchronisation automatique revendiquée.
- **Consoles** : nouvelles illustrations SVG natives dans `src/shop-console-art.tsx` et `src/shop-console-art.css`, adaptées aux 38 modèles du catalogue et à leurs variantes, utilisées sur la vitrine et dans le formulaire. Illustrations de l’administration conservées.

Le **build final et le contrôle TypeScript ont réussi avec 82 modules**. Recette à **1280 px et 320 px** : trois engagements et trois avis visibles, aucun débordement horizontal, 38 choix radio et 38 SVG avec identification de leur silhouette, identifiants de gradients uniques, Xbox Series X et Series S visuellement distinctes et sélection d’un modèle fonctionnelle. Publication vérifiée le **13 octobre 2026** : version active sur 100 % du trafic Cloudflare ; SHA-256 du HTML, du JavaScript, du CSS, du logo, de la police et de sa licence identiques au build final ; API publique en HTTP 200 et toutes les routes privées contrôlées en HTTP 401 sans exposition de données. La suite métier complète n’a pas été relancée : le résultat de **474 tests du 12 octobre 2026** est conservé comme historique, sans le présenter comme une validation automatisée de cette évolution visuelle.

Le compte administrateur principal de la D1 a été créé. La vérification a constaté un seul compte, une connexion réussie et le rôle effectif `super_admin` via `/api/auth/me`. La seule session de vérification a été déconnectée, puis un nouvel appel a été refusé en **HTTP 401**. Aucun client, dossier ou Store d’atelier n’a été modifié ; le SQL privé de préparation a été supprimé. Les identifiants ont été remis séparément, hors du dépôt : aucun secret, empreinte de mot de passe ou chemin privé n’est documenté ici.

## Reprise du 13 octobre : gestion et cadres du formulaire

Modifications préparées dans les sources :

- Identité RépaRapid de la connexion magasin, de la navigation et des écrans de gestion ; logo des factures et noms des fichiers téléchargés harmonisés.
- Nom d’atelier importé par défaut présenté via `workshopDisplayName`, noms personnalisés conservés et identifiants internes de stockage/session inchangés.
- Styles dédiés `src/backoffice-theme.css` et `src/backoffice-components.css`, avec préservation des couleurs métier ; cadres, SVG et libellés du formulaire bornés dans `src/repair-intake.css`.

Recette réalisée sur une **API Node temporaire en mémoire**, avec deux clients et des dossiers fictifs :

- Connexion et **neuf pages de gestion** contrôlées : logo original, sidebar noire, actions rouges, Oxanium et aucune mention visible de La Clinique Rétro.
- Modale d’ajout d’une console recevant les styles du thème.
- À **320 px** : tableau de bord, clients, réglages, factures et aperçu généré sans débordement ; ouverture/fermeture du menu et navigation fonctionnelles.
- Aperçu de facture simple fictive conservant le total de **27,15 €**, avec nom RépaRapid, logo et séparateurs rouges. Aucune impression, aucun PDF ni facture de production.
- Formulaire public à **1280, 390 et 320 px** : 38 cartes, 38 SVG et aucune illustration hors cadre ; récapitulatif après sélection d’une PS5 Digital contenu.
- Déconnexion locale contrôlée : dossiers retirés et retour à la connexion. Onglets temporaires fermés et dimensions du navigateur rétablies après la recette.

Le **build final et TypeScript ont réussi avec 85 modules**. La publication est vérifiée sur 100 % du trafic Cloudflare ; les SHA-256 du HTML, du JavaScript, du CSS, du logo, de la police et de sa licence correspondent au build final. L’API publique répond en HTTP 200 et **cinq routes privées** contrôlées refusent les appels anonymes en HTTP 401 sans exposition de données. Aucun nouveau résultat de test métier n’est annoncé. La validation de **474 tests du 12 octobre** et la publication précédente des engagements/avis/illustrations restent des résultats historiques datés. Aucune API, migration ou donnée de production n’a été modifiée pour cette harmonisation.

## Dernière reprise du 13 octobre : demandes du site et contact

Recette sur une base temporaire en mémoire, avec demandes et coordonnées fictives :

- **Demandes du site** : trois demandes publiques parmi neuf dossiers hors site ; seules les trois demandes du site apparaissent. Filtres, compteurs, recherche et tri disponibles.
- Confirmation de réception physique : compteur **À réceptionner** ramené à zéro et dossier au statut **Réception**. Clôture : un dossier **Prêt à récupérer** et filtre correspondant affichant une demande. Étapes et compteurs conservés après rechargement.
- Cartes et SVG contenus à **1280 px et 320 px**, sans débordement. Silhouettes `ShopConsoleArt` utilisées dans cette vue ; photos de consoles conservées.
- Portail du même client : badge et description **Prête à récupérer**, invitation à organiser le retrait ou le retour avec l’atelier, aucune donnée interne exposée.
- **Contactez-nous** accessible depuis le portail : coordonnées publiques, téléphone, e-mail, itinéraire, horaires et réseaux sociaux ; section sans débordement à **1280 px et 320 px**.
- Quatre champs obligatoires contrôlés avec des valeurs fictives : prénom et nom limités à 80 caractères chacun, e-mail à 254 et message à 3 000 ; validation du format e-mail.

Le bouton **Ouvrir mon e-mail** prépare un `mailto:`. Il n’a pas été soumis pendant la recette : aucun message n’a été envoyé et aucune transmission à un backend n’est implémentée. **Prête à récupérer** reste le libellé d’un dossier `terminee`, sans nouveau suivi d’expédition ou de remise.

`npm test` : **476 réussis (431 + 45)**, aucun échec ni test ignoré, avec deux tests supplémentaires du parcours révisé sur Node et Worker. TypeScript et build final de **87 modules** réussis. Aucune API, structure de projection, migration ou donnée de production modifiée. Publication vérifiée sur **100 % du trafic Cloudflare** : SHA-256 du HTML, du JavaScript, du CSS, du logo, de la police et de sa licence conformes au build final ; API publique en HTTP 200 et cinq routes privées contrôlées en HTTP 401 sans exposition de données.

## Validation finale du 13 octobre : backend et fichiers publics

Liste explicite d’assets publics partagée entre Node et Worker, refus des fichiers non autorisés même copiés dans `dist/`. Le build vérifie **public/ avant Vite**, pour détecter les liens que Vite peut déréférencer ; seules les images de marque, le favicon, la police et sa licence fixes sont admis, sans HTML ou faux bundle JavaScript/CSS copié. `dist/` reste contrôlé après Vite contre liens symboliques, exports, configurations, source maps et fichiers inconnus. Les exports et brouillons Reparapid sont exclus du dépôt. Les réglages permettent la suppression confirmée de l’ancienne copie locale, sans purge automatique, sans retrait d’une copie modifiée depuis sa lecture et sans modification du serveur.

Résultat final : **510 tests réussis (465 Node/domaine/API + 45 Cloudflare)**, aucun échec ni test ignoré ; **38 tests ciblés de confidentialité** réussis. **14 tests d’apparence** réussis, dont la parité des 38 modèles du catalogue entre site et atelier. TypeScript et le build final de **87 modules** validés ; contrôle des cinq fichiers sources publics et huit fichiers de build réussi. Aucun schéma, contrat métier ou migration ne change. Le backend conserve les gardes de session, propriétaire, atelier, origine, CSRF et révision.

Recette privée sur serveur Node en mémoire, avec un client, douze consoles, neuf dossiers et une demande de pièce client entièrement fictifs :

- Connexion admin et réglages sans inscriptions ; ancienne route `#/super-admin/registrations` affichant une page inexistante.
- Tableau de bord et détail de réparation sans demandes de pièces clients ; paiement et coût fictif de **27,15 €** conservés.
- Inventaire avec onze illustrations `ShopConsoleArt` et un repli pour un modèle non couvert ; identifiants de gradients uniques. Aucun SVG hors cadre ni débordement horizontal à **1280 et 320 px**.
- Portail du même client : section, compteur et action de pièces absents malgré une demande encore présente dans les données ; statistiques et illustrations communes conservées, sans débordement à **320 px**.
- Suppression locale : copie fictive changée entre lecture et clic conservée, confirmation restant ouverte ; après relecture et nouvelle confirmation, copie supprimée et boutons de récupération/suppression retirés.
- Déconnexions client/admin retirant les vues privées ; onglet temporaire fermé, dimensions du navigateur rétablies et serveur temporaire arrêté. Le JSON du Store serveur est resté **strictement inchangé**. Aucun export, import, reset ou paiement réel.

Le retrait visible des pièces clients concerne uniquement le magasin et le portail principaux RépaRapid. Les ateliers distincts, le stock, les accessoires, les anciennes données `clientParts` et les API sont conservés.

Le menu **Inscriptions** et sa branche d’interface sont retirés ; les réglages et libellés ne proposent plus de créer ou valider d’autres administrateurs/ateliers. Le compte du magasin, les comptes clients et l’admission sont préservés ; les anciennes API restent inchangées. Les illustrations de l’atelier utilisent celles du site, avec photos prioritaires et repli pour les modèles non couverts.

Publication vérifiée sur **100 % du trafic Cloudflare** : SHA-256 du HTML, du JavaScript, du CSS, du logo, de la police et de sa licence identiques au build final ; API publique en HTTP 200 et cinq routes privées contrôlées en HTTP 401 sans exposition de données. Vérification complémentaire : quatre API privées en HTTP 401 avec `no-store`, et **18 requêtes GET/HEAD vers neuf chemins de fichiers interdits en HTTP 404 avec `no-store`**. Aucune migration, réinitialisation ou modification de données de production.

Ces contrôles ne chiffrent pas le JSON dans la base ou les exports explicites. Les données fournies à un navigateur autorisé y restent lisibles. La différence de réponse à l’inscription pour une adresse déjà enregistrée reste connue et n’est pas présentée comme corrigée ; sa fermeture complète requiert un parcours de possession d’e-mail encore à décider.

## Recettes historiques de La Clinique Rétro

Navigateur intégré et serveur Node avec SQLite en mémoire et données fictives :

- Facture multiconsole, montant nul, TVA, puis format simple sans coordonnées légales ni numéro.
- Invalidation de l’aperçu au changement de format/champ et quand le serveur contient une révision de prix plus récente.
- Facture longue, sans diagnostic ou note privée dans le document.
- Déconnexion : formulaire et aperçu privés retirés.
- Listing complet des réparations clients, filtres, défilement clavier.
- Cartes desktop et écrans 320/390 px, libellés, navigation et symbole euro.
- Pièces en attente : 3 demandes / 4 unités / 2 clients, exclusion des autres statuts et conservation d’une demande du dossier clôturé.
- Trois totaux distincts, exclusion d’une réparation personnelle du total théorique, lien vers le bon dossier et absence de débordement à 320 px.
- Logo retravaillé : proportions à 24 / 39 / 47 / 64 / 80 px, sidebar à 39 px et accueil à 47 px. Build complet réussi ; la suite métier n’a pas été relancée pour cette modification limitée au SVG.
- Dernier ajustement : console inclinée à −6° et boutons réalignés ; proportions contrôlées de 24 à 80 px. Synthèse côte à côte vérifiée à 1280 et 1101 px : séparateur vertical, en-têtes et début des listes alignés, 22 dossiers conservés et 20 boutons de paiement. Défilement clavier indépendant, filtre Payées donnant 2 dossiers, retour à Toutes donnant 22 dossiers et remettant la liste en haut. À 320 px : listes empilées, en-tête de pièces lisible et aucun défilement horizontal. Build complet réussi ; pas de nouvelle suite métier pour ces changements SVG / disposition.
- Publication [identifiant historique retiré] : page HTTP 200, références et hashes JS/CSS/SVG identiques au build validé, logo incliné observé sur l’accueil publié.

L’action Imprimer / Enregistrer en PDF s’appuie sur le dialogue du navigateur. La validation de l’aperçu et de cette commande ne signifie pas qu’un PDF a été automatiquement enregistré sur disque.

## Déploiement initial Cloudflare — historique du 12 octobre 2026

La nouvelle vitrine RépaRapid est publiée sur https://reparapid.aldeguer-remi.workers.dev et contrôlée le 12 octobre 2026 : le Worker sert le nouveau déploiement à 100 %, les SHA-256 du HTML, du JavaScript et du CSS correspondent au build, l’API publique renvoie les coordonnées du magasin et les routes privées renvoient 401 sans session. Le déploiement ne modifie aucun schéma ni aucune donnée de la D1 ; les quatre migrations de l’installation initiale restent suffisantes pour ce parcours.

À cette date, le domaine [reparapid.fr](https://reparapid.fr/) conservait son site WordPress et aucun DNS n’avait été modifié. Les coordonnées publiques du magasin provenaient de ce site ; aucune donnée client réelle n’avait été utilisée pendant cette recette. La connexion administrateur en production a été vérifiée après création du compte principal le **13 octobre 2026**, sans modifier l’atelier. Aucun paiement ni envoi de colis réel n’a été réalisé.

Après publication, relever le Version ID Wrangler, vérifier la réponse de l’URL publique et comparer les références/hashes JS-CSS au build. Pour une modification API, vérifier les routes/protections concernées. GET /api/store et GET /api/admin/invoice-source doivent refuser une requête anonyme.

Une courte propagation Cloudflare peut servir l’ancien HTML : examiner la réponse avant de redéployer. Recetter les mutations uniquement sur des données explicitement destinées au test.

## Limites

Les tests ne remplacent pas un audit indépendant, un test d’intrusion ou une validation juridique des factures. Ils ne vérifient pas la réception réelle d’un e-mail Resend ou un paiement bancaire.

Le workflow .github/workflows/ci.yml exécute tests et build. Aucun résultat de CI distante n’a été consulté pour cette reprise ; les résultats ci-dessus sont locaux.

## Recette de présentation du parcours — 13 octobre 2026

La section « Votre réparation, pas à pas » distingue les actions du client et la prise en charge à l’atelier. Contrôle à 1280 / 390 / 320 px : quatre étapes lisibles, texte contenu, une colonne sur mobile, liens vers `#/demande-reparation` et `#/espace-client` opérationnels, ancre directe `#/accueil?section=rp-how` accessible et focalisée. Aucun compte, colis, paiement ou e-mail n’a été créé ou envoyé. Recette sur API publique temporaire en mémoire. TypeScript et le build final Vite sont validés (87 modules). Publication vérifiée sur 100 % du trafic Cloudflare : HTML, JavaScript, CSS, logo, police et licence servis identiques au build par SHA-256 ; API publique 200 et cinq routes privées contrôlées 401 sans exposition de données. Les 476 tests de la reprise précédente restent datés ; aucune suite métier relancée pour ce changement de texte et de disposition.
