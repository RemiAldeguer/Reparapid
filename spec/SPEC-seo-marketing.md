# Tableau de bord SEO et marketing

Statut : implémenté, testé et publié sur OVH le 4 décembre 2026.

Demande : ajouter un véritable onglet dans l’administration du magasin Réparapid. Cette évolution accompagne la gestion des administrateurs en cours ; elle ne change pas les données des réparations.

## Comportement attendu

- Un onglet « SEO & marketing », réservé aux administrateurs du magasin principal, donne une vue lisible sur ordinateur et mobile.
- Les indicateurs de demandes proviennent des dossiers du site déjà chargés par le serveur : cohortes des 30 ou 90 derniers jours, comparaison à la période précédente, attente d’envoi, devis proposés/acceptés, évolution et modèles demandés. Les dossiers créés manuellement sont exclus. Les chiffres décrivent les demandes, sans prétendre mesurer les visites ou l’attribution d’une campagne.
- La couverture SEO provient du catalogue et du paquet réellement construit : guides, pages publiques, sitemap, robots, index llms et liens publics utiles. Aucun score de classement ni preuve d’indexation n’est inventé.
- Google Analytics et Clarity affichent leur état de configuration et permettent d’ouvrir les rapports externes. Sans connexion à leurs API, leurs chiffres ne sont pas recopiés ou simulés. Le panneau ne charge aucun script tiers ni iframe et respecte le périmètre privé sans suivi.
- Une liste courte de prochaines actions aide à entretenir les contenus, surveiller les requêtes Google et les parcours publics. Elle reste explicite sur ce qui est vérifié et ce qui exige les outils externes.

## Contrat et validation

La synthèse technique utilise une lecture authentifiée commune aux serveurs Node, Worker et PHP, sans secret, sans donnée client et sans requête vers une adresse fournie par le navigateur. Les ateliers distincts sont refusés côté serveur. Les états de chargement, erreur/reprise et absence de données sont prévus.

Validation : tests de calcul des cohortes, contrôle des droits et parité des réponses, compilation, tests du projet, navigateur aux tailles bureau/mobile. Les bases de recette sont temporaires et fictives. Publication OVH par nouvelle release avec sauvegarde et préservation de la configuration et des données.

## Synthèse technique livrée

`GET /api/admin/marketing` renvoie un DTO version 1 : origine canonique, compteurs de contenu, liens de découverte, identifiants publics des deux balises et absence explicite de statistiques de trafic/recherche importées. Le générateur inscrit cet instantané non secret dans un bloc JSON inerte de l’accueil construit. Les trois backends relisent le même document livré, sans dépendre de variables d’environnement de compilation absentes à l’exécution. Le bilan ne crée aucune table, n’écrit aucun dossier et ne contacte aucun fournisseur.
