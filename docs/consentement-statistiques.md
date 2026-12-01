# Consentement et statistiques Réparapid

Spécification du **1er décembre 2026** : préparer Google Analytics 4 pour l’audience et Microsoft Clarity pour les mouvements, clics et cartes de chaleur. Les identifiants de projets doivent provenir des comptes du propriétaire ; aucun identifiant fictif n’est activé en production.

## Comportement attendu

1. Une première visite publique affiche un panneau français, aux couleurs RépaRapid, avec « Tout refuser », « Tout accepter » et « Personnaliser ». Le refus et l’acceptation ont le même format. Les cookies nécessaires à la connexion restent indépendants.
2. Aucun script, ping, requête ou cookie de ces fournisseurs avant accord. Deux finalités séparées, désactivées par défaut. Choix daté et versionné, conservé 180 jours ; retrait accessible sur chaque page et arrêt des outils lors du retrait.
3. Le suivi porte exclusivement sur l’accueil, les pages vitrine et les tutoriels connus. Formulaire de réparation, connexions, comptes, backoffice, paramètres libres et routes inconnues sont exclus. Un changement vers ces espaces recharge un document sans outil tiers avant tout rendu privé.
4. GA4 reçoit des URL publiques normalisées, sans recherche, fragment ou identifiant client. Aucune publicité ni personnalisation. Clarity reçoit des signaux de consentement v2 ; le contenu est explicitement masqué et les espaces exclus ne sont jamais instrumentés.
5. Le même panneau fonctionne sur l’application et les documents statiques, sans charger le bundle du backoffice dans les tutoriels. Une configuration manquante ou invalide laisse les outils inactifs.

## Validation au 1er décembre 2026

787 tests passent (721 Node/domaine/API et 66 Worker), dont douze scénarios de confidentialité. TypeScript et build de 160 fichiers publics validés. Recette des trois choix, mémorisation, Échap, accueil/tutoriel/espace client/politique, à 1280 et 320 px. Les fournisseurs sont simulés dans les tests. Les 160 assets publiés sont identiques au build, les routes privées restent protégées et les métadonnées D1 sont préservées. Les comptes externes ne sont pas finalisés : aucune collecte effective ni réception dans les tableaux de bord n’est encore validée. Voir TESTS.md pour les limites.

## Références de mise en œuvre

- [CNIL : refus, consentement et retrait](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ).
- [Google : mode de consentement de base](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic).
- [Microsoft : consentement Clarity v2](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2).
- [Microsoft : masquage du contenu](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking).

La configuration des comptes, durées de conservation chez les fournisseurs et vérifications de collecte effective reste distincte de l’installation technique. Ne pas annoncer une propriété Analytics ou un projet Clarity créé sans vérification de leur compte.

## Activer les projets du magasin

Les variables suivantes sont des identifiants publics de balises, pas des clés API. Elles sont lues par le générateur lors du build, puis incluses dans le petit script de consentement. Les modifier seulement dans les secrets d’exécution du Worker ne modifie pas les fichiers déjà construits.

- `PUBLIC_SITE_ORIGIN` : origine HTTPS exacte de la cible, workers.dev actuellement, puis `https://reparapid.fr` lors de la bascule.
- `PUBLIC_GA4_ID` : identifiant de mesure du flux Web GA4, au format `G-…`.
- `PUBLIC_CLARITY_ID` : identifiant du projet Web Clarity.

Les valeurs absentes laissent le fournisseur inactif. Les valeurs invalides font échouer le build sans afficher la saisie. Ne pas ajouter de balise directe ou un second gestionnaire de consentement dans l’HTML : cela contournerait les gardes communs.

Dans Google Analytics, créer ou sélectionner une propriété **Réparapid**, fuseau **France**, devise **EUR**, puis un flux Web du domaine final. Désactiver les mesures améliorées automatiques (historique, formulaires, recherches, liens) : l’intégration envoie elle-même les vues publiques normalisées. Garder les signaux Google et les fonctionnalités publicitaires désactivés ; limiter la conservation des données utilisateur au besoin du magasin, avec 2 mois comme point de départ. Dans Clarity, créer ou sélectionner le projet **Réparapid**, activer l’exigence de consentement et le masquage **Strict**. Ne pas ajouter d’identifiants clients, de variables de compte ou d’exclusion contournant les gardes de l’application.

Après configuration et reconstruction, contrôler en navigation de recette : aucun appel fournisseur avant choix ni après refus, uniquement le fournisseur de la finalité acceptée, vues GA4 dans le temps réel, cartes/interactions Clarity avec contenu masqué, arrêt au retrait et absence de chargement dans les espaces privés, y compris via précédent/suivant. Cette vérification réelle reste nécessaire : les tests locaux simulent les fournisseurs et ne prouvent pas la réception dans leurs comptes.

## Limites et retrait

GA4 est chargé en mode de consentement de base : aucun ping dit sans cookie avant accord. Les stockages publicitaires restent refusés. Les cookies Google sont limités à 180 jours sans mise à jour glissante ; Clarity gère ses propres cookies. Le consentement expire après 180 jours et ses cookies accessibles sont supprimés lors du contrôle suivant sans accord. Un retrait désactive les balises, demande l’effacement des cookies de mesure sur ce domaine et recharge le document pour retirer les écouteurs tiers. Les cookies HttpOnly de session et les données de réparation restent indépendants. Les données déjà reçues par les fournisseurs ne sont pas effacées automatiquement par cette action.

Le suivi est volontairement absent des URL comportant des paramètres libres et de la politique de cookies. L’initialisation se limite à une liste positive de pages publiques. Quand les fournisseurs sont configurés, franchir la frontière entre pages suivies et espaces exclus provoque un chargement complet avant tout rendu privé ; les anciennes URL `/#/…` et `/index.html#/…` restent valides.
