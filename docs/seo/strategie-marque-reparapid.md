# Stratégie de contenu : être le premier « RépaRapid » sur Google

Rédigée le 18 décembre 2026. À relire tous les mois avec les chiffres de la Search Console.

## 1. Où on en est

**Recherche « reparapid » dans la Search Console (17 septembre – 16 décembre 2026)** : 36 clics, 135 affichages, position moyenne 2,2. Quand Google montre reparapid.fr sur cette recherche, c'est presque toujours en 1re position (1,0 à 1,4 chaque jour en décembre).

**Recherche neutre du 18 décembre** (sans compte Google, lieu inconnu) : reparapid.fr est absent des 19 premiers résultats. Devant lui :

| Rang | Résultat | Ce que c'est |
| --- | --- | --- |
| 1 | PagesJaunes « RépaRapid au Kremlin Bicêtre » | notre fiche, qui renvoie déjà vers reparapid.fr |
| 2 | reparapid49.fr | Réparapid', dépannage d'électroménager à Baugé-en-Anjou (49) |
| 3 | 118 712 « RépaRapid au Kremlin Bicêtre » | notre fiche, qui renvoie déjà vers reparapid.fr |
| 4 à 19 | reparapid49.fr, Pappers, societe.com, annuaire-entreprises, Le Figaro Entreprises… | presque tout concerne Réparapid' (SIREN 978 264 059) |

**Pourquoi** :
- **Google choisit selon le lieu** : pour un nom partagé par deux entreprises, il montre celle qui est près de la personne qui cherche.
- **Les annuaires d'entreprises parlent de l'autre** : Réparapid' est la raison sociale de l'homonyme, alors que notre société s'appelle VESTY GAMES 3. Pappers, societe.com et l'annuaire officiel lui donnent donc une dizaine de pages au nom exact.
- **Notre marque est peu citée ailleurs avec un lien** vers reparapid.fr, hors PagesJaunes, 118 712 et la fiche Google.

**Ce qui va bien** : le site progresse vite sur les recherches génériques. Il est passé de 462 affichages et 9 clics par jour le 7 décembre à 3 368 affichages et 27 clics le 16 décembre. Ces recherches comptent beaucoup plus que « reparapid », qui ne fait qu'environ 1,5 affichage par jour.

## 2. Objectif

Que Google relie « RépaRapid » à l'atelier du Kremlin-Bicêtre **partout en France**, pas seulement autour du magasin :
1. reparapid.fr dans les 3 premiers résultats d'une recherche neutre sur « reparapid » ;
2. notre fiche Google « Réparapid » dans le panneau de droite ;
3. d'autres contenus RépaRapid (vidéos, avis, réseaux) en page 1, pour pousser les annuaires de l'homonyme plus bas.

**Indicateurs suivis chaque mois** :
- position et affichages de « reparapid » dans la Search Console ;
- nombre de recherches contenant la marque (« reparapid ps5 », « reparapid avis »…) ;
- capture d'une recherche neutre (navigation privée, hors Île-de-France si possible) ;
- clics venant des fiches Google, grâce aux liens suivis.

## 3. Levier 1 : les signaux de marque sur le site

**Déjà en place**
- Titre de l'accueil commençant par la marque : « RépaRapid · Réparation de consoles par envoi postal en France », publié le 18 décembre (commit `e5c1a0e`).
- Toutes les pages finissent par « | RépaRapid ».
- Données structurées de l'atelier : nom, variantes « Réparapid » et « RépaRapid Le Kremlin-Bicêtre », raison sociale, lien vers la fiche Google, Instagram et TikTok.

**Prêt, à publier** : les variantes du nom déclarées aussi pour le site lui-même (`WebSite.alternateName`). Google s'en sert pour choisir le nom du site affiché au-dessus de chaque résultat.

**À faire avec les informations de Steve** : enrichir la page [À propos](https://reparapid.fr/a-propos/). Aujourd'hui, elle explique le service mais ne raconte pas l'atelier. Il faut :
- l'année d'ouverture de l'atelier et son histoire en quelques lignes ;
- l'équipe : prénoms, rôle, photo, spécialités (consoles, micro-soudure, rétro…) ;
- des chiffres réels : nombre de réparations par an, consoles les plus réparées, note Google ;
- les engagements : garantie d'un an, devis avant réparation, médiation CM2C.

Google fait davantage confiance à l'entité la mieux décrite. Ces informations doivent être vraies et vérifiables : rien ne sera inventé.

## 4. Levier 2 : du contenu régulier signé RépaRapid

C'est le cœur de la stratégie. Chaque nouvelle page associe la marque à une vraie intervention. Google voit ainsi « RépaRapid » lié à la réparation de consoles, et plus seulement à un nom.

### 4.1 Les « cas d'atelier » (1 à 2 par semaine)

Une page par vraie réparation faite au magasin, par exemple « PS5 qui s'éteint toute seule : réparation à l'atelier RépaRapid ». Contenu :
- photos avant et après, prises à l'atelier ;
- la panne décrite par le client, en reformulant ;
- le diagnostic et la solution ;
- la durée et un ordre de prix (« à partir de », en cohérence avec la grille tarifaire) ;
- un lien vers la page du modèle et vers la demande de réparation.

**Ce qu'il faut de Steve à chaque fois** : 2 à 4 photos et 3 lignes (appareil, panne, ce qui a été fait). Je rédige la page à partir de ça.

**Règles** :
- aucune donnée personnelle : pas de nom de client, pas de numéro de série lisible, pas d'étiquette d'envoi sur les photos ;
- demander l'accord du client avant de publier des photos de son appareil ;
- aucun cas inventé ou embelli.

À développer : un type de page « cas d'atelier » sur le modèle des guides, avec sa liste, ses données structurées et son entrée dans le sitemap. Environ une journée de travail, à lancer quand les premiers cas sont prêts.

### 4.2 Une page « Avis clients RépaRapid »

Elle viserait la recherche « reparapid avis ». Elle présenterait la note et le nombre d'avis Google (aujourd'hui 4,9 sur 93), une sélection d'avis déjà montrés sur l'accueil et un lien pour laisser un avis. Les extraits doivent rester courts et renvoyer vers la fiche Google.

### 4.3 Les guides (déjà 168)

On continue, à un rythme plus lent que les cas d'atelier. Priorité aux pannes que l'atelier répare vraiment, avec un lien vers le cas d'atelier correspondant quand il existe.

### 4.4 Calendrier des 8 premières semaines

| Semaine | Site | Fiche Google et réseaux |
| --- | --- | --- |
| 1 (22 déc.) | Page À propos enrichie | 1 post Google : « l'atelier RépaRapid ouvert pendant les fêtes » |
| 2 | 1er cas d'atelier (PS5 ou Switch) | Post Google + Reel ou TikTok du cas |
| 3 | 2 cas d'atelier | Post Google, 5 photos de l'atelier sur la fiche |
| 4 | Page Avis clients | Relance d'avis aux clients du mois |
| 5 | 2 cas d'atelier | Post Google + 1re vidéo YouTube |
| 6 | 1 cas d'atelier + 1 guide | Post Google |
| 7 | 2 cas d'atelier | Post Google + vidéo |
| 8 | Bilan : chiffres Search Console, recherche neutre | Ajustement du plan |

## 5. Levier 3 : la marque citée ailleurs, avec un lien

| Action | Qui | État |
| --- | --- | --- |
| Fiche Google RépaRapid : catégories, description, site, logo | Rémi | Fait le 14 décembre |
| Fiche Google RépaRapid : 1 post par semaine avec un lien suivi vers la nouveauté du site | Rémi | À lancer |
| Répondre à chaque avis en citant « RépaRapid » et le service | Rémi ou Steve | À lancer |
| Demander un avis Google à chaque restitution (QR code au comptoir, lien dans l'e-mail de fin) | Steve | À lancer |
| Fiche Google Maxxi Games : lien suivi vers reparapid.fr et service « Réparation » | Steve | Message envoyé |
| Instagram et TikTok : reparapid.fr en bio, « RépaRapid » dans chaque vidéo de réparation | Steve | À faire |
| Chaîne YouTube « RépaRapid » : Shorts de réparations, lien vers le site | Steve et Rémi | À créer |
| PagesJaunes et 118 712 : déjà liés au site ; ajouter photos et services consoles | Steve | À compléter |
| Apple Plans (Business Connect), Bing Places, Facebook : même nom, adresse, téléphone et site partout | Rémi | À créer |
| maxxi-games.fr : lien de la page du magasin vers reparapid.fr | Steve, avec la franchise | À demander |
| Presse et partenaires locaux : magazine municipal du Kremlin-Bicêtre, actu.fr Val-de-Marne, associations et écoles proches | Steve | Plus tard |

**À ne jamais faire** : acheter des liens ou des avis, publier de faux avis, citer l'homonyme ou le dénigrer.

## 6. Levier 4 : le nom officiel (décision pour Steve)

Les annuaires d'entreprises, qui occupent une grande partie de la page 1, lisent le registre officiel. Deux démarches peuvent rééquilibrer :

1. **Déclarer « RépaRapid » comme nom commercial de VESTY GAMES 3** au registre (RNE), par une modification sur le guichet unique de l'INPI. Les annuaires afficheraient alors RépaRapid pour notre société aussi.
2. **Déposer la marque « RépaRapid » à l'INPI.** Le 18 décembre, la base des marques françaises de l'INPI ne contenait aucune marque « Réparapid » ou « Reparapid ». Les marques de l'Union européenne n'ont pas été vérifiées.

Le dépôt protégerait le nom pour les services de réparation, mais Réparapid' existe aussi comme raison sociale. **Il faut faire vérifier les droits de chacun par un conseil en propriété industrielle ou un avocat avant de déposer.** C'est une décision juridique, pas une action SEO.

## 7. Ce que cette stratégie ne promet pas

- Google décide seul. Sur un nom partagé, une personne près de Baugé-en-Anjou verra probablement toujours l'homonyme en premier, et c'est normal.
- Les effets se mesurent en semaines ou en mois, pas en jours.
- La recherche « reparapid » reste marginale : l'essentiel du trafic viendra des recherches comme « réparation PS5 par envoi postal ». Les cas d'atelier servent aussi ces recherches.
