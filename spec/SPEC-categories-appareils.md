# Évolution : catégories d’appareils — V1

Statut au **5 décembre 2026** : **publié et vérifié sur OVH**, code `d8767ef`. Suite globale 903 tests, puis 15 tests d’apparence du correctif final, 26 suites PHP/MySQL, TypeScript, build et audit SEO réussis ; recette fictive bureau/mobile et 1 105 GET en ligne vérifiés. [Preuves et limites](../TESTS.md).

## Ajustement du 5 décembre — publié

Publié et vérifié sur OVH, code `3f8ac31` : 75 tests ciblés, TypeScript, build, recette bureau/mobile et 1 105 GET verts ; 22 PHP/gabarits et catalogue métier inchangés.

L’accueil Téléphone affiche six familles : iPhone, Samsung, Google Pixel, Xiaomi, Motorola et Autre téléphone. Un lien borné `telephone=…` ouvre l’étape 2 sans imposer de modèle exact. Le modèle est choisi parmi les 45 références existantes, ou renseigné via « Autre téléphone », avant les symptômes et le compte. Les liens `modele=…` restent prioritaires et la famille ne devient jamais un champ API.

Les trois pictogrammes de catégorie sont des SVG monochromes cohérents. Les dessins des manettes partagés entre vitrine, formulaire, tutoriels et suivi sont retravaillés par modèle : DualSense/Edge, DualShock, Xbox/Elite, Switch Pro et deux générations de Joy-Con. Aucun catalogue serveur, tarif, donnée ou schéma n’est modifié par cet ajustement.

## Objectif et parcours

Permettre de demander réellement une réparation de console, téléphone ou accessoire depuis le même accueil et le même formulaire, sans ajouter un parcours de démonstration ni dupliquer le suivi client.

- L’accueil et la première étape du formulaire proposent **Console / Téléphone / Accessoire**. **Console** reste la catégorie par défaut ; PS5, Switch 2, Xbox Series puis Switch restent les premiers choix de l’accueil.
- **Téléphone** présente six familles sur l’accueil, puis 45 modèles exacts et « Autre téléphone » dans le formulaire. **Accessoire** présente 11 choix, dont « Autre accessoire », avec DualSense en premier.
- Le changement de catégorie réinitialise le modèle et les symptômes devenus incompatibles. Le formulaire filtre les modèles et les marques de la catégorie choisie. Les variantes des consoles restent facultatives.
- Le lien `#/demande-reparation?modele=…` préselectionne le modèle et sa catégorie. Les anciens liens de consoles restent valides. Les choix `other`, `other-phone` et `other-accessory` exigent une marque/modèle saisi par le client.
- Le modèle, la panne et le compte aboutissent aux routes existantes d’inscription ou de création authentifiée. La fiche d’envoi, le portail et le dossier magasin utilisent les données réellement enregistrées.
- Les illustrations sont partagées entre sélection, récapitulatif et affichages existants ; les téléphones et accessoires utilisent un dessin adapté à leur catégorie.

## Contrat et invariants

La catégorie est **dérivée du modèle du catalogue**, avec `console` comme défaut historique. Elle ne devient pas un nouveau champ d’entrée API. Le corps d’admission conserve sa liste stricte de champs ; un `deviceType` fourni par le client est refusé, même si sa valeur semble cohérente.

Les suggestions décrivent les symptômes propres au type et au modèle : téléphone, accessoire ou console. Une panne appartenant seulement à une autre catégorie est refusée côté serveur. Les choix « Autre » conservent leur catégorie et leur modèle personnalisé normalisé. Node, Worker et PHP doivent accepter et refuser les mêmes entrées ; la ressource de catalogue PHP est générée depuis la référence TypeScript.

Le stockage historique des appareils et dossiers reste compatible : **aucune migration de schéma**. Toute admission commence à `attente-envoi`, avec coût d’intervention inconnu, sans paiement ni devis automatique. Les forfaits existants restent des informations de référence configurées par le magasin ; ajouter une catégorie ne crée aucun tarif. Préserver sessions, CSRF, propriétaires, isolation d’atelier, atomicité et idempotence des demandes.

## Guides associés

Le lot ajoute **48 guides distincts** sur les consoles récentes et leurs accessoires : 16 Sony, 16 Nintendo, 16 Xbox/Steam Deck. Le catalogue atteint **168 guides**. Le périmètre vérifié du lot est de **199 pages HTML indexables** et **186 liens canoniques dans `llms.txt`**.

Les nouveaux guides portent la date éditoriale **2026-12-05**. Les 24 guides d’origine restent datés du 13 octobre 2026 et les 96 suivants du 14 octobre ; reconstruire le site ne modifie pas ces dates. Les procédures, limites et sources constructeur restent propres au modèle traité.

## Références de mise en œuvre

| Partie | Référence |
| --- | --- |
| Catalogue, catégories, choix « Autre », pannes | [repair-intake-catalog.ts](../src/repair-intake-catalog.ts) |
| Sélecteur et textes de catégorie | [intake-device-category.tsx](../src/intake-device-category.tsx) |
| Accueil et formulaire | [public-home.tsx](../src/public-home.tsx), [repair-intake.tsx](../src/repair-intake.tsx) |
| Illustrations partagées | [device-art.tsx](../src/device-art.tsx), [shop-console-art.tsx](../src/shop-console-art.tsx) |
| Admission canonique et parité PHP | [repair-intake-domain.ts](../src/repair-intake-domain.ts), [Intakes.php](../ovh/php/src/Intakes.php) |
| Guides et dates | [repair-guides-manifest.mjs](../src/repair-guides-manifest.mjs) |

## Vérification et publication

Les tests ciblés vérifient les catégories, les modèles choisis et personnalisés, les pannes incompatibles, les champs forgés, l’absence de prix/paiement automatique et le maintien de `attente-envoi`. Les API Node/Worker et la parité PHP traversent la création réelle sur données fictives ; la recette complète PHP/MySQL passe **26/26 suites**, sans test ignoré, puis nettoie ses bases et son serveur temporaires. [Résultats et incidents](../TESTS.md).

Commandes de recette : `npm test`, `PUBLIC_SITE_ORIGIN=https://reparapid.fr npm run build`, `PHP_BINARY=/chemin/php npm run test:ovh-php` avec MySQL local éphémère. Vérifier aussi sélection et changement de catégorie sur ordinateur/mobile, arrivée dans le bon formulaire et conservation du parcours d’envoi. La publication OVH vérifie les 396 fichiers du paquet après sauvegarde cohérente des 15 tables et préserve données et configuration privée. Les preuves de suite globale, build, recette et version servie sont consignées dans [TESTS.md](../TESTS.md) ; le Worker historique reste une redirection.
