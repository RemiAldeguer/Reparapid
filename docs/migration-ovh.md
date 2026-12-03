# Migration de Réparapid vers OVH

Préparation commencée le **23 novembre 2026**. L’utilisateur souhaite conserver **l’offre OVH déjà souscrite** et remplacer l’ancien site sur `https://reparapid.fr/`. L’offre et les accès doivent être relevés dans l’espace client avant de choisir le déploiement. Aucun nouvel abonnement n’est autorisé par cette préparation.

## Vérification du 3 décembre 2026

L’utilisateur confirme une cible **entièrement hébergée chez OVH**, après adaptation et avant bascule. L’espace client est accessible. L’offre existante est **PRO mutualisée**, avec PHP 8.0 global, SSH/SFTP actifs et une base utilisée sur dix disponibles. Aucun VPS n’a été relevé dans les services présentés. La liste officielle des [langages du mutualisé](https://docs.ovhcloud.com/fr/guides/web-cloud/web-hosting/web-hosting-main-info) ne fournit pas le serveur Node permanent dont l’application a besoin.

L’utilisateur a tranché : **conserver strictement l’infrastructure PRO actuelle et adapter le backend en PHP/MySQL**. Aucun VPS ni nouvel abonnement ne doit être commandé. Un dépôt de fichiers statiques ne suffirait pas aux comptes, dossiers, diagnostics, paiements et e-mails.

L’adaptation sous `ovh/php/` possède désormais le domaine, l’API, les comptes et les notifications. Les contrôles locaux réels prouvent la compatibilité des deux profils de mots de passe existants via Sodium, les transactions MySQL/InnoDB, le contrôle des révisions et l’isolation des ateliers. Des tests différentiels comparent les règles PHP aux sources TypeScript/Node canoniques ; des scénarios HTTP composés traversent les diagnostics, choix clients, virements et récupérations avec un fournisseur simulé. Cette validation locale ne constitue pas encore une recette sur l’hébergement OVH. Les outils de transfert de données restent utilisés uniquement sur des données fictives. Voir [le paquet et son exploitation](../ovh/README.md) et [l’export/import hors ligne](../ovh/MIGRATION_OUTILS.md).

La zone DNS complète a été copiée depuis le mode textuel OVH dans une sauvegarde locale privée, puis la fenêtre a été annulée sans soumission. La copie contient SOA, NS, trois MX, les entrées web A/AAAA, TXT, SRV et CNAME. Aucun enregistrement ni serveur DNS n’a été modifié. Préserver les entrées de messagerie lors de la future bascule.

Un build isolé pour `https://reparapid.fr` est prêt : **134 modules, 160 fichiers publics, 145 documents HTML**. Canonical, `og:url`, sitemap, JSON-LD, liens internes et références d’assets sont contrôlés. Les identifiants GA4/Clarity restent vides. Ce paquet reste **non publié** et exige l’API du projet ; il ne constitue pas un backend OVH. Les correctifs de routage/confidentialité et de dépendance préparés localement ne sont pas encore synchronisés ni annoncés comme publiés.

La délégation technique vers le compte OVH personnel a été enregistrée et relue : une identité, domaine/zone DNS/hébergement seulement, avec le groupe d’actions techniques. Les droits de facturation et le compte principal sont préservés. Une sauvegarde SQL WordPress datée du 3 décembre a également été téléchargée et copiée en privé : gzip complet et empreinte vérifiés, 91 instructions de création de tables ; aucune restauration réelle effectuée.

Une archive initiale des fichiers WordPress a été transférée et vérifiée : 39 504 fichiers réguliers, fichiers de configuration attendus présents et gzip complet. WordPress étant resté actif, `tar` signale une modification du répertoire `wp-content` pendant la lecture. Cette archive ne doit pas être présentée comme une copie finale cohérente ; refaire la sauvegarde après maîtrise des écritures à la bascule. Le premier paquet isolé uploadé a également révélé des métadonnées AppleDouble et des modes trop restrictifs : une archive propre sans métadonnées macOS est préparée, à extraire avec conservation des permissions puis à vérifier avant exposition. Aucun dossier du site public n’a été remplacé.

La migration demeure inachevée : accès de déploiement et capacité PHP réelle de la cible à vérifier, sauvegarde intégrale des fichiers WordPress encore à réaliser, copie finale des données et configuration privée d’envoi à reprendre, puis recette avant bascule. Le WordPress et le Worker existants restent en service. Les accès privés, captures, archives et détails opérationnels restent hors du dépôt public.

## Sauvegardes initiales vérifiées au 1er décembre 2026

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
3. Exporter le dump D1 cohérent via `ovh/scripts/export-d1-snapshot.mjs`, puis importer le snapshot privé dans une nouvelle base MySQL/InnoDB dédiée, avec le schéma `ovh/php/schema.sql`. Les outils refusent une cible déjà peuplée, conservent les révisions, comptes, profils scrypt et historiques, et réalisent l’import dans une transaction. Ne jamais demander les mots de passe clients ni réinitialiser leurs comptes pour contourner ce transfert. Prévoir de nouvelles sessions sur le domaine final. Les liens contenus dans les notifications déjà enregistrées restent historiques ; traiter les éventuels messages encore en attente avant réactivation du consommateur.
4. Préparer `PUBLIC_SITE_ORIGIN=https://reparapid.fr`, `APP_ORIGIN` et `MAIL_PORTAL_ORIGIN` pour la cible. La clé Resend n’appartient pas à l’export D1 : la configurer directement dans les secrets du nouvel hébergement, sans la placer dans le chat. Conserver le routage privé de test tant que l’utilisateur n’a pas demandé sa levée.
5. Reprendre les identifiants publics GA4 et Clarity dans l’environnement de build, reconstruire pour le domaine final et revalider le consentement avant toute collecte. Les choix sont propres à chaque origine : une préférence workers.dev ne se transfère pas automatiquement au domaine.
6. Mettre en ligne et contrôler les anciens chemins et les médias selon le [plan SEO](seo/migration-reparapid.md). Préserver les vrais 404 et éviter une redirection générique de tous les anciens chemins vers l’accueil.
7. Tester sur données fictives : création de demande, connexion, diagnostic, choix client, paiements enregistrés par le magasin, récupération, documents et notifications simulées. Vérifier isolation, CSRF, accès privés et absence de secrets dans les assets.

## Bascule et retour arrière

La bascule vient après validation de la cible. Éviter deux bases acceptant des écritures simultanées et deux consommateurs de la même file d’e-mails. Le flag privé `MIGRATION_READ_ONLY` est disponible sur Node, Worker et PHP, désactivé par défaut. Lorsqu’il vaut exactement `true` ou `'true'`, les mutations API répondent 503 et les nouveaux traitements d’e-mails ne démarrent plus. Les travaux déjà engagés peuvent encore finir : contrôler leur drainage, les leases et la stabilité des métadonnées avant la copie finale, sans se limiter à attendre un TTL fixe. Retirer le gel sur la cible seulement après import et vérification ; conserver la source maîtrisée pour éviter les doubles écritures.

Modifier seulement les enregistrements web requis. Préserver MX, SPF, DKIM, DMARC et les vérifications existantes. Les DNS étant déjà chez OVH, ne pas les réinitialiser par défaut ; un changement d’hébergement ne requiert pas automatiquement un transfert de domaine. [Édition de la zone DNS OVH](https://docs.ovhcloud.com/fr/guides/web-cloud/domains/dns-zone-edit).

Après bascule : contrôler les réponses publiques, API privées, certificat, canonical, sitemap, anciennes URL, médias, stockage et envois. Conserver l’ancien hébergement et les sauvegardes pour retour arrière. Toute reprise d’écritures sur la cible doit être prise en compte avant un retour vers la base précédente ; une restauration aveugle ferait perdre les nouveaux dossiers. Suivre le [guide Google de changement d’hébergement](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes).

**Migration non terminée à ce stade :** accès de déploiement et capacités PHP réelles à vérifier, sauvegarde complète des fichiers WordPress à effectuer, cible à installer et bascule à valider. Les archives locales et la copie SQL sont vérifiées ; elles ne sont pas encore une publication sur OVH.
