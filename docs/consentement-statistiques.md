# Consentement et statistiques Réparapid

Spécification du **1er décembre 2026** : préparer Google Analytics 4 pour l’audience et Microsoft Clarity pour les mouvements, clics et cartes de chaleur. Les identifiants de projets doivent provenir des comptes du propriétaire ; aucun identifiant fictif n’est activé en production.

## Comportement attendu

1. Une première visite publique affiche un panneau français, aux couleurs RépaRapid, avec « Tout refuser », « Tout accepter » et « Personnaliser ». Le refus et l’acceptation ont le même format. Les cookies nécessaires à la connexion restent indépendants.
2. Aucun script, ping, requête ou cookie de ces fournisseurs avant accord. Deux finalités séparées, désactivées par défaut. Choix daté et versionné, conservé 180 jours ; retrait accessible sur chaque page et arrêt des outils lors du retrait.
3. Le suivi porte exclusivement sur l’accueil, les pages vitrine et les tutoriels connus. Formulaire de réparation, connexions, comptes, backoffice, paramètres libres et routes inconnues sont exclus. Un changement vers ces espaces recharge un document sans outil tiers avant tout rendu privé.
4. GA4 reçoit des URL publiques normalisées, sans recherche, fragment ou identifiant client. Aucune publicité ni personnalisation. Clarity reçoit des signaux de consentement v2 ; le contenu est explicitement masqué et les espaces exclus ne sont jamais instrumentés.
5. Le même panneau fonctionne sur l’application et les documents statiques, sans charger le bundle du backoffice dans les tutoriels. Une configuration manquante ou invalide laisse les outils inactifs.

## Validation au 1er décembre 2026

787 tests passent (721 Node/domaine/API et 66 Worker), dont douze scénarios de confidentialité. TypeScript et build de 160 fichiers publics validés. Recette des trois choix, mémorisation, Échap, accueil/tutoriel/espace client/politique, à 1280 et 320 px. Les fournisseurs sont simulés dans les tests. Les 160 assets publiés sont identiques au build, les routes privées restent protégées et les métadonnées D1 sont préservées. À cette date, les comptes externes n’étaient pas finalisés ; ce résultat ne valide pas une collecte effective. Voir TESTS.md pour les limites.

## État des projets au 4 décembre 2026

La propriété GA4 et le projet Clarity sont créés pour le domaine final, après approbation des conditions par l’utilisateur. Leurs identifiants réels sont intégrés au petit bootstrap effectivement servi sur reparapid.fr. Ils ne sont pas reproduits dans la documentation ; aucune clé API n’est exposée.

- GA4 : mesures améliorées du flux, signaux Google et fonctions publicitaires désactivés ; conservation des données utilisateur et événement à deux mois, réinitialisation de conservation désactivée et données géographiques précises désactivées. La détection automatique propre à la balise Google est également désactivée pour ses six catégories ; la version de configuration correspondante est publiée et son état Publiée a été contrôlé. Une simple sauvegarde avait initialement laissé ce changement en brouillon.
- Clarity : masquage Strict sélectionné. Les signaux de consentement v2 et l’exclusion des pages privées restent assurés par l’intégration.
- Sources intégrées : ancres des guides et collections autorisées exactement par page à partir du même catalogue que le rendu. Le skip link, les sommaires et les familles conservent leur périmètre public ; paramètres libres, fragments privés ou inconnus et ancres d’une autre page sont refusés. L’intégration transmet la seule URL canonique sans fragment.

La recette réelle en production observe les scripts et les documents : aucun script tiers avec les deux finalités refusées, GA4 seul après le choix statistique, Clarity seul après le choix mouvements. Une ancre publique de guide conserve le document ; l’ouverture du formulaire et le retrait imposent un document neuf sans script tiers. Le retour au guide réapplique les choix. Aucune erreur ni alerte console observée ; les préférences sont remises à deux refus. Le contrôle n’utilise pas de moniteur réseau HTTP : ces observations ne prouvent pas exhaustivement l’absence de tout ping. Les tests automatisés des appels et fournisseurs restent simulés.

GA4 confirme réellement des premières visites et événements `page_view` dans son temps réel. La déduplication exacte après publication de la configuration fournisseur n’a pas été retestée ; les observations antérieures et le cache éventuel ne permettent pas de la déclarer acquise. Aucun enregistrement n’est encore affiché dans Clarity au dernier contrôle ; les sessions, cartes de chaleur et leur contenu masqué restent à vérifier une fois disponibles. Voir [TESTS.md](../TESTS.md) pour les résultats de publication.

## Références de mise en œuvre

- [CNIL : refus, consentement et retrait](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ).
- [Google : mode de consentement de base](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic).
- [Microsoft : consentement Clarity v2](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2).
- [Microsoft : masquage du contenu](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking).

La présence d’une balise, le respect du consentement observé dans le navigateur et la réception chez le fournisseur sont des preuves distinctes. La réception est confirmée pour GA4 ; elle reste à confirmer pour les enregistrements Clarity.

## Activer les projets du magasin

Les variables suivantes sont des identifiants publics de balises, pas des clés API. Elles sont lues par le générateur lors du build, puis incluses dans le petit script de consentement. Les modifier seulement dans les secrets d’exécution du Worker ne modifie pas les fichiers déjà construits.

- `PUBLIC_SITE_ORIGIN` : origine HTTPS exacte de la cible, `https://reparapid.fr` en production et désormais par défaut dans les sources.
- `PUBLIC_GA4_ID` : identifiant de mesure du flux Web GA4, au format `G-…`.
- `PUBLIC_CLARITY_ID` : identifiant du projet Web Clarity.

Les valeurs absentes laissent le fournisseur inactif. Les valeurs invalides font échouer le build sans afficher la saisie. Ne pas ajouter de balise directe ou un second gestionnaire de consentement dans l’HTML : cela contournerait les gardes communs.

Pour une autre installation, créer ou sélectionner une propriété **Réparapid**, fuseau **France**, devise **EUR**, puis un flux Web du domaine final. Désactiver les mesures améliorées automatiques (historique, formulaires, recherches, liens) : l’intégration envoie elle-même les vues publiques normalisées. Garder les signaux Google et les fonctionnalités publicitaires désactivés ; limiter la conservation des données utilisateur et événement au besoin du magasin, avec deux mois comme point de départ et sans réinitialisation automatique. Dans Clarity, sélectionner le projet autorisé, activer l’exigence de consentement et le masquage **Strict**. Ne pas ajouter d’identifiants clients, de variables de compte ou d’exclusion contournant les gardes de l’application.

**Deux réglages GA4 distincts à vérifier :** désactiver les mesures améliorées du flux Web, puis ouvrir les paramètres de la balise Google → **Gérer la détection automatique des événements**. Désactiver séparément historique/navigation, défilement, clics sortants, formulaires, vidéos et téléchargements. Enregistrer et rouvrir ces paramètres pour confirmer les six choix désactivés, puis vérifier s’ils constituent une modification en brouillon du conteneur associé. Dans ce cas, ouvrir sa présentation → **Envoyer** → **Publier et créer une version**, puis contrôler l’état **Publiée** de la version contenant ce changement. Une sauvegarde seule ne l’active pas. Le réglage du flux ne désactive pas nécessairement celui de la balise. Cette publication concerne la configuration fournisseur : elle ne demande ni script Tag Manager supplémentaire dans l’application ni nouveau build du site.

À chaque changement de configuration et reconstruction, contrôler en navigation de recette : scripts présents selon le choix, vues GA4 dans le temps réel, cartes/interactions Clarity avec contenu masqué lorsqu’elles sont disponibles, arrêt au retrait et absence de chargement dans les espaces privés, y compris via précédent/suivant. Les tests locaux simulés ne prouvent pas à eux seuls la réception dans les comptes des fournisseurs. Une vérification exhaustive des appels réels exige un contrôle réseau distinct.

## Limites et retrait

GA4 est chargé en mode de consentement de base : aucun ping dit sans cookie avant accord. Les stockages publicitaires restent refusés. Les cookies Google sont limités à 180 jours sans mise à jour glissante ; Clarity gère ses propres cookies. Le consentement expire après 180 jours et ses cookies accessibles sont supprimés lors du contrôle suivant sans accord. Un retrait désactive les balises, demande l’effacement des cookies de mesure sur ce domaine et recharge le document pour retirer les écouteurs tiers. Les cookies HttpOnly de session et les données de réparation restent indépendants. Les données déjà reçues par les fournisseurs ne sont pas effacées automatiquement par cette action.

Le suivi est volontairement absent des URL comportant des paramètres libres et de la politique de cookies. L’initialisation se limite à une liste positive de pages publiques. Quand les fournisseurs sont configurés, franchir la frontière entre pages suivies et espaces exclus provoque un chargement complet avant tout rendu privé ; les anciennes URL `/#/…` et `/index.html#/…` restent valides.
