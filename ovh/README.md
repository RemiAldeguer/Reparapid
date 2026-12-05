# Adaptation OVH PRO — en recette

Cette cible conserve le frontend et les contrats de l’application, avec PHP 8.4+ 64 bits, PDO MySQL/InnoDB, Sodium, cURL, mbstring et intl. Elle n’utilise aucun serveur Node ni appel au Worker pour exécuter les requêtes. Le code Node reste la référence utilisée par les tests différentiels.

## Construire un paquet isolé

Construire d’abord le frontend pour `https://reparapid.fr`, puis fournir son dossier vérifié et un **nouveau dossier de sortie inexistant** :

```sh
node ovh/scripts/package-release.mjs /chemin/build-verifie /chemin/nouvelle-release
```

Le paquet sépare :

- `public/` : seuls fichiers web ; son `index.php` traite aussi les fichiers statiques à partir du manifeste autorisé.
- `app/` : PHP, ressources, schéma SQL et scripts CLI, hors de la racine web.
- `private/` : exemple de configuration ; aucun secret ou compte réel n’est fourni.

Configurer le dossier racine du site sur **`public/` uniquement**. Copier `private/config.php.example` vers `private/config.php`, remplir les valeurs directement sur l’hébergement et appliquer les permissions **0600**. Le placeholder de destinataire de test est volontairement invalide : les envois restent bloqués tant que le routage privé de test n’a pas été repris correctement. Les informations bancaires et dossiers n’appartiennent pas à ce fichier public ni au paquet.

Le fichier `.ovhconfig` de la cible demande PHP 8.4/Stable64. OVH autorise ce fichier dans le document root ; recetter cette cible séparément avant toute modification du WordPress global. [Documentation OVH](https://docs.ovhcloud.com/fr/guides/web-cloud/web-hosting/configure-your-web-hosting).

Sur la cible PRO recettée, le filtre ModSecurity mutualisé refuse les requêtes PUT avant PHP, y compris une sauvegarde valide. Le fichier `.ovhconfig` utilise donc `http.firewall=none` ; les contrôles applicatifs de session, origine, CSRF, révision, validation et isolation restent actifs. L’A/B sur la recette limitée par IP a rétabli les sauvegardes et validé les refus applicatifs attendus. Ne pas modifier le pare-feu global d’un autre site pour cette cible.

Le chargement de l’application **ne crée ni table ni compte**. Le schéma et l’import des données exigent une cible contrôlée et une sauvegarde préalable. `release-files.json` contient les empreintes des fichiers du paquet ; il ne remplace pas la sauvegarde des données. Recréer le paquet après une modification de source.

## Ajout des administrateurs du magasin

Une base déjà en service reçoit uniquement les deux tables `rp_staff_admins` et `rp_staff_sessions`. Construire et vérifier une nouvelle release, sauvegarder la base hors du Web puis lancer son script avec la configuration privée courante :

```sh
php /chemin/nouvelle-release/app/bin/migrate-staff-admins.php --config /chemin/config.php
php /chemin/nouvelle-release/app/bin/migrate-staff-admins.php --config /chemin/config.php --apply
```

La première commande inspecte sans modifier ; `--apply` crée seulement les tables manquantes sous un verrou de migration. La vérification contrôle colonnes, index, clés étrangères et contraintes, ainsi que l’empreinte des tables historiques avant/après. Le principal, son mot de passe et ses sessions sont conservés. Une écriture concurrente légitime peut faire échouer cette dernière comparaison : contrôler l’état avant toute reprise. Les deux créations DDL MySQL se valident individuellement ; une interruption partielle se reprend sans suppression. L’HTTP ne crée aucune table.

Après contrôle du schéma, basculer le relais vers la release en conservant la configuration et les sauvegardes privées. Un retour à l’ancien code laisse les tables additives en place. Il ne faut pas revenir sans examen après création de membres : l’ancienne version ne reconnaît ni leurs sessions ni la réservation de leur adresse.

## Connexion MySQL chiffrée

L’application, le CRON et l’import de snapshot utilisent la même connexion PDO. Le mode privé `database.tlsMode` vaut **`verify-full` par défaut** : hors boucle locale, `database.tlsCaFile` est obligatoire et le nom `host` doit correspondre au certificat serveur. Fournir une CA officiellement authentifiée auprès de l’hébergeur, sans considérer un certificat récupéré sur la connexion comme une preuve de confiance. Le chemin PEM doit être absolu, canonique, hors de `public/`, lisible, sans lien symbolique ni droit d’écriture pour le groupe ou les autres utilisateurs.

Le choix explicite **`database.tlsMode='encrypted'`** exige TLS sans vérifier l’identité du certificat serveur ; il accepte notamment un certificat auto-signé ou au nom différent. La CA devient facultative ; si elle est renseignée, les contrôles du fichier PEM sont conservés. Ce choix appartient uniquement à la configuration privée du déploiement. Le pilote **mysqlnd et OpenSSL** sont requis ; une option de chiffrement demande TLS avant la connexion et un `Ssl_cipher` non vide est exigé avant toute requête métier ou d’import. Aucun repli vers une connexion distante en clair n’est prévu.

Le DSN reste limité à `host`, `port`, `dbname`, `charset=utf8mb4` ou un `unix_socket` explicite, sans doublons ni options libres. En mode strict, seuls `127.0.0.1`, `::1` et un socket Unix réel au chemin canonique peuvent omettre la CA pour les tests locaux ; une CA fournie active TLS même localement. `encrypted` impose TLS également sur la boucle locale. `localhost` reste refusé pour éviter un choix implicite de socket. [Options PDO MySQL](https://www.php.net/manual/en/class.pdo-mysql.php), [syntaxe du DSN](https://www.php.net/manual/en/ref.pdo-mysql.connection.php).

## Médias historiques

L’option `--legacy-media=/chemin/manifeste-prive.json` ajoute seulement des médias explicitement vérifiés. Le format est :

```json
{"root":"/chemin/archive-medias","files":[{"pathname":"/wp-content/uploads/annee/mois/image.png","filename":"wp-content/uploads/annee/mois/image.png","contentType":"image/png","size":123,"sha256":"empreinte-sha256-reelle-sur-64-caracteres"}]}
```

Les chemins doivent appartenir à l’inventaire public historique. Le paquet contrôle taille, SHA-256, format réel et absence de liens symboliques. Il n’active un alias historique que lorsque son fichier est inclus. Une archive de sauvegarde contenant SQL, données clients ou secrets ne doit jamais être fournie comme dossier public.

## Notifications et CRON

Les changements métier et les messages sont enregistrés dans la même transaction. L’envoi utilise des leases persistants et des clés d’idempotence. Le point d’entrée termine la réponse puis traite un petit lot ; la tâche CLI reprend les messages restants :

```sh
php app/bin/process-notifications.php private/config.php
```

Choisir explicitement **PHP 8.4 ou supérieur** pour cette tâche, indépendamment de la version globale de l’ancien site. OVH mutualisé ne planifie les CRON qu’au plus une fois par heure : les reprises après erreur ou sans trafic peuvent donc être différées. Ne pas lancer deux consommateurs source/cible au moment de la migration. Aucun envoi réel n’est nécessaire à la recette. [Limites CRON OVH](https://docs.ovhcloud.com/fr/guides/web-cloud/web-hosting/cron-tasks).

Pour le gel de bascule, `MIGRATION_READ_ONLY` vaut exactement `true` ou la chaîne `'true'`. Le réglage privé bloque les mutations API en 503 avec `Retry-After: 60`, ainsi que les nouveaux lots d’e-mails, sans effacer la file. Node et Worker prennent aussi en charge ce flag ; PHP le lit dans la configuration privée, son environnement de notification ou l’environnement du processus. Son défaut reste désactivé. Les requêtes et lots déjà engagés sous l’ancienne configuration peuvent finir : confirmer leur drainage et la stabilité des données et leases avant l’export final. Le TTL d’un lease ne suffit pas à lui seul à établir cette fin globale.

## Recette locale

```sh
PHP_BINARY=/chemin/php npm run test:ovh-php
```

Cette commande découvre toutes les suites `*-test.php` et `*.test.mjs` de `tests/ovh-php`, compile les références métier JavaScript puis exécute chaque suite avec une base neuve. Elle exige PHP 8.4+ 64 bits avec les extensions de la cible et un serveur MySQL local éphémère. Le défaut est `127.0.0.1:33079` ; pour un autre port local, définir `OVH_MYSQL_TEST_ADMIN_DSN` au format `mysql:host=127.0.0.1;port=PORT;charset=utf8mb4`, sans nom de base. Pour cette instance locale de test, le compte par défaut est `root`, avec un mot de passe vide ; le contrôleur et toutes les suites reçoivent les mêmes valeurs. Les variables `OVH_MYSQL_TEST_USER` et `OVH_MYSQL_TEST_PASSWORD` permettent de les remplacer, sans les ajouter au dépôt. L’utilisateur de test doit pouvoir créer et supprimer ses bases temporaires.

L’orchestrateur attribue lui-même les noms `reparapid_test_*` avec un suffixe aléatoire. Il refuse les serveurs non locaux, les collisions et les schémas déjà présents ; il ne nettoie que ses propres bases. La suite d’import réserve aussi une base de rollback neuve. Les données, mots de passe et transports de mail sont fictifs ; aucun appel Resend réel n’est nécessaire. Un runtime manquant, une erreur ou un test ignoré interrompt la recette avec un code non nul. `OVH_MYSQL_TEST_DSN` sert aux suites individuelles ; si cette variable est déjà présente au lancement de l’orchestrateur, sa cible doit être locale/de test et son nom n’est jamais réutilisé.

Les contrôles réels du transport TLS disposent d’une commande distincte, avec PHP/mysqlnd, OpenSSL et un binaire MySQL local :

```sh
OVH_MYSQLD_BINARY=/chemin/mysql/bin/mysqld PHP_BINARY=/chemin/php npm run test:ovh-php:tls
```

Elle crée des autorités, certificats et serveurs MySQL jetables uniquement en boucle locale. Elle vérifie le mode strict et ses refus de CA/nom invalides, puis le mode `encrypted` avec certificat non reconnu ou au nom différent, toujours avec chiffrement effectif. Un serveur sans TLS doit être refusé dans les deux modes. Elle arrête ses serveurs et retire ses fichiers temporaires ; aucune base existante ni service distant n’est utilisé. Une dépendance manquante ou un contrôle échoué interrompt la commande, sans test ignoré.

`npm test` conserve les tests canoniques Node/Worker. Ces commandes sont distinctes et nécessaires pour vérifier le port sans affaiblir les contrats d’origine. Un succès local ne prouve ni l’installation des extensions sur OVH, ni une livraison réelle d’e-mail, ni une bascule de domaine.

La publication du paquet seul ne prouve pas une migration terminée. Les accès de déploiement, les extensions et limites réelles OVH, les sauvegardes WordPress/base, l’import final, le HTTPS, le domaine et les parcours complets doivent être vérifiés avant bascule.

## Redirection du Worker historique

Après validation du site OVH et de ses données importées, `cloudflare/migration-redirect.mjs` peut remplacer le point d’entrée du Worker historique, sans modifier le serveur Worker normal.
Ce point d’entrée sans état redirige les navigations publiques GET/HEAD en 308 vers `https://reparapid.fr` en conservant chemin et paramètres ; les API et les autres méthodes répondent 410 sans cache, sans accéder à la D1 ni aux e-mails.
Retirer les assets et les tâches planifiées de sa configuration privée, conserver la base D1 pour le retour arrière et vérifier les contrôles ciblés avec `node --test tests/cloudflare-migration-redirect.test.mjs` avant publication.
