# Migration de Réparapid vers OVH

Préparation commencée le **23 novembre 2026**. L’utilisateur souhaite conserver **l’offre OVH déjà souscrite** et remplacer l’ancien site sur `https://reparapid.fr/`. L’offre et les accès doivent être relevés dans l’espace client avant de choisir le déploiement. Aucun nouvel abonnement n’est autorisé par cette préparation.

## État vérifié au 1er décembre 2026

- L’ancien domaine utilise des DNS et une messagerie OVH. Un relevé DNS public partiel est sauvegardé ; il ne remplace pas un export complet de zone depuis le compte.
- La nouvelle application reste publiée sur son Worker Cloudflare et sa D1 dédiée. Aucun DNS, contenu WordPress, secret d’envoi ou dossier de production n’a été modifié.
- Les sources de la version du 23 novembre sont archivées depuis Git. Les sauvegardes D1 et les 139 médias ont été revérifiés le 1er décembre. Le panneau de consentement et les intégrations statistiques sont préparés depuis cette archive ; refaire une sauvegarde des sources et des données finales avant la migration.
- Un export SQL complet de la D1 a été sauvegardé, réimporté dans une SQLite privée et vérifié par `integrity_check`, `foreign_key_check` et le validateur métier. C’est une sauvegarde initiale : refaire un export final après maîtrise des écritures au moment de la bascule.
- Les **139 fichiers médias historiques** sont archivés et vérifiés par taille, type réel et SHA-256 : **138 images et une vidéo MP4**, soit 62 369 424 octets. Les alias de ces médias restent à activer uniquement lorsque les fichiers seront effectivement servis sur la cible.

Les sauvegardes et manifestes sont dans `.backups/migration-ovh-2026-11-23/`, exclu de Git. Répertoire privé, fichiers de données protégés ; ne jamais les copier dans `public/`, `dist/`, une documentation ou le dépôt public. Aucun mot de passe, empreinte de mot de passe, token de session, secret serveur ou donnée client réelle n’est consigné dans ce guide.

## Vérifier l’offre existante

L’application possède un serveur **Node et SQLite** distinct du Worker. Il exige une version Node compatible, un processus serveur permanent et un stockage privé persistant. Le simple envoi du répertoire `dist/` ne fournit ni comptes clients, ni diagnostic, ni gestion des réparations.

Dans OVH, relever les services du domaine et de l’hébergement, les capacités d’exécution et les accès de déploiement. Réutiliser le service souscrit s’il permet ce fonctionnement. Si l’offre existante ne l’exécute pas, présenter les adaptations possibles avant toute réécriture du backend ou commande d’un autre service. La page commerciale [Node.js OVH](https://www.ovhcloud.com/fr/web-hosting/nodejs-hosting/) ne prouve pas les capacités de l’offre du compte.

## Préparer la cible avant la bascule

1. Sauvegarder intégralement WordPress et sa base depuis les accès autorisés ; l’archive des médias publics ne remplace pas cette sauvegarde. Exporter la zone DNS complète et relever les valeurs utiles au retour arrière.
2. Déployer la version complète sur une cible de recette adaptée à l’offre, avec les secrets hors des fichiers web et les données hors de la racine publique. Vérifier HTTPS, redémarrage, permissions du stockage et sauvegardes.
3. Si le serveur Node est utilisé, préparer et tester la conversion D1 vers SQLite : Store fragmenté, comptes et empreintes de mots de passe, préférences, notifications et autres tables nécessaires. Les profils scrypt de Node et Worker sont différents ; copier les empreintes sans prise en charge explicite ne permet pas de conserver la connexion. Ne jamais demander les mots de passe clients ni réinitialiser leurs comptes pour contourner ce problème. Prévoir de nouvelles sessions sur le domaine final.
4. Préparer `PUBLIC_SITE_ORIGIN=https://reparapid.fr`, `APP_ORIGIN` et `MAIL_PORTAL_ORIGIN` pour la cible. La clé Resend n’appartient pas à l’export D1 : la configurer directement dans les secrets du nouvel hébergement, sans la placer dans le chat. Conserver le routage privé de test tant que l’utilisateur n’a pas demandé sa levée.
5. Reprendre les identifiants publics GA4 et Clarity dans l’environnement de build, reconstruire pour le domaine final et revalider le consentement avant toute collecte. Les choix sont propres à chaque origine : une préférence workers.dev ne se transfère pas automatiquement au domaine.
6. Mettre en ligne et contrôler les anciens chemins et les médias selon le [plan SEO](seo/migration-reparapid.md). Préserver les vrais 404 et éviter une redirection générique de tous les anciens chemins vers l’accueil.
7. Tester sur données fictives : création de demande, connexion, diagnostic, choix client, paiements enregistrés par le magasin, récupération, documents et notifications simulées. Vérifier isolation, CSRF, accès privés et absence de secrets dans les assets.

## Bascule et retour arrière

La bascule vient après validation de la cible. Éviter deux bases acceptant des écritures simultanées et deux consommateurs de la même file d’e-mails. Maîtriser les écritures et envois, réaliser la copie finale puis vérifier les comptes et dossiers avant ouverture.

Modifier seulement les enregistrements web requis. Préserver MX, SPF, DKIM, DMARC et les vérifications existantes. Les DNS étant déjà chez OVH, ne pas les réinitialiser par défaut ; un changement d’hébergement ne requiert pas automatiquement un transfert de domaine. [Édition de la zone DNS OVH](https://docs.ovhcloud.com/fr/guides/web-cloud/domains/dns-zone-edit).

Après bascule : contrôler les réponses publiques, API privées, certificat, canonical, sitemap, anciennes URL, médias, stockage et envois. Conserver l’ancien hébergement et les sauvegardes pour retour arrière. Toute reprise d’écritures sur la cible doit être prise en compte avant un retour vers la base précédente ; une restauration aveugle ferait perdre les nouveaux dossiers. Suivre le [guide Google de changement d’hébergement](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes).

**Migration non terminée à ce stade :** accès au compte OVH et capacités de l’offre à vérifier, sauvegarde complète WordPress à effectuer, cible à installer et bascule à valider. Les archives locales sont vérifiées ; elles ne sont pas encore une publication sur OVH.
