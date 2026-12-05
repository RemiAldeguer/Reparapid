# Outils privés de migration D1 vers OVH

Ces outils préparent un transfert hors ligne. Ils ne contactent pas Cloudflare, ne changent aucun DNS et n’envoient aucun e-mail. La configuration et les sauvegardes réelles restent hors des sources publiques. Le plan de bascule demeure dans `docs/migration-ovh.md`.

## Exporter un fichier déjà sauvegardé

Prérequis : Node **24.10 ou supérieur** pour l’autoriseur SQLite, avec le support TypeScript natif.

```sh
node --experimental-strip-types ovh/scripts/export-d1-snapshot.mjs --input /chemin/prive/export-d1.sql --output /chemin/prive/snapshot-neuf.json
```

L’entrée peut être un export SQL ou une SQLite. Les SQLite sont ouvertes en lecture seule avec un autoriseur qui refuse les fonctions arbitraires, y compris dans les colonnes générées. Le SQL est interprété uniquement dans une SQLite en mémoire avec autoriseur strict : aucune pièce jointe de base, extension, vue, trigger, table virtuelle ou pragma de fichier. Les noms d’ateliers sont des UUID et les tables appartiennent à une liste fixe.

La sortie est créée exclusivement avec les droits **0600**, sans écraser un fichier existant. Les sources du projet et dossiers web sont interdits comme destination ; `.backups/` ignoré par Git reste permis. Les liens symboliques de répertoire sont résolus avant ce contrôle. Aucune donnée de compte ou de client n’est affichée.

Le format versionné `reparapid-ovh-snapshot`, version `1`, contient :

- `exportedAt` en millisecondes et `workshops`, avec `workshopId` égal à `root` ou un UUID ;
- Store validé par **`src/domain.ts`**, administrateur, comptes clients, préférences et historique d’e-mails de chaque atelier ;
- métadonnées des ateliers et demandes d’inscription historiques de la plateforme.

Les fragments D1 sont assemblés dans l’ordre et leur révision est vérifiée. Les anciennes sessions, index de sessions, limites et baux ne sont pas transférés. Les claims d’e-mails sont vidés ; les statuts, compteurs de tentatives, dates, identifiants fournisseur et payloads historiques sont conservés. Une table d’atelier non enregistrée qui contient des données fait refuser l’export.

Limites explicites : entrée de 256 Mio maximum, snapshot de transfert de **64 Mio maximum**, Store de 20 Mio par atelier. Une entrée plus volumineuse nécessite une stratégie de transfert adaptée avant bascule, sans troncature. Le dump source doit être une sauvegarde cohérente produite après maîtrise des écritures et des consommateurs d’e-mails.

## Importer dans une nouvelle base MySQL

Utiliser une **base dédiée neuve**, avec le schéma `ovh/php/schema.sql` préalablement appliqué. L’import refuse les tables étrangères, les moteurs non InnoDB, un schéma incomplet et toute donnée déjà présente. Il ne réinitialise ni ne vide une base existante.

```sh
php ovh/php/bin/import-snapshot.php --input /chemin/prive/snapshot-neuf.json --config /chemin/prive/config.php
```

Le fichier de configuration suit le même contrat que l’application : `database` contient `dsn`, `user`, `password`, et les chemins publics/manifestes et l’origine sont validés par `loadConfiguration`. Il doit rester protégé, hors de la racine publique ; aucun secret ne se passe dans les arguments de commande. Le snapshot doit être privé en 0600. La commande fonctionne uniquement en CLI.

`Migration::import(Database $db, array $snapshot): array` valide chaque atelier avec le domaine PHP et réalise tous les inserts dans **une seule transaction**. Une erreur sur le dernier atelier annule aussi les ateliers précédents. Une seconde exécution sur la même cible est refusée : aucun historique n’est rejoué ou dupliqué. Le résultat de la classe est un récapitulatif numérique ; la CLI n’affiche pas les données.

Les profils scrypt existants Worker et Node sont conservés byte pour byte. PHP Sodium les vérifie sans connaître les mots de passe et les nouveaux hashes PHP utilisent le profil Worker. Le sel historique est une chaîne HEX **ASCII de 32 octets** ; ne pas utiliser `hex2bin`. Les clients doivent se reconnecter sur le domaine final, puisque les anciennes sessions sont volontairement exclues.

L’application et le CRON doivent rester arrêtés durant l’import et la recette initiale. La clé Resend et le destinataire de test appartiennent à la configuration privée, pas au snapshot. Les liens `portalUrl` déjà enregistrés dans les payloads d’e-mails restent historiques : leur devenir doit être traité dans le plan de bascule, sans prétendre qu’un changement de configuration les réécrit.

## Transactions et protection des hachages

`Database::mutateWorkshop($wid, $expectedRevision, $mutation, $guard)` verrouille le Store, vérifie la révision, exécute la mutation et revalide la garde avant publication. Les écritures annexes de comptes/outbox partagent le même commit. Le callback reçoit le Store courant et la base ; il retourne son Store validé. Pour générer les événements avant publication, le caller doit donner à son état `after` la révision courante + 1. Une mutation identique reste idempotente ; `saveWorkshop` force une nouvelle révision pour un PUT explicite.

Les gardes d’authentification doivent faire des lectures `FOR UPDATE` des sessions/comptes dans cette transaction. `query()` exécute uniquement du SQL serveur statique, avec paramètres liés et clauses `workshop_id` explicites ; il n’ajoute pas automatiquement le périmètre d’atelier.

`withHashLease($wid, $callback, $nowMs)` vérifie l’atelier mais utilise un plafond **global de deux calculs**, partagé par tous les processus et ateliers, comme le limiteur parent Node. Le bail est acquis et committé avant le calcul ; aucun verrou n’est conservé pendant scrypt. La libération `finally` vérifie le propriétaire du bail. Le TTL de 60 secondes permet de récupérer un processus mort. Il faut vérifier que le coût de hachage réel sur la cible reste nettement inférieur à ce TTL ; une opération survivant à son expiration peut chevaucher son remplaçant. La méthode refuse d’être appelée dans une transaction métier déjà ouverte.

## Recette sur données fictives

Le frontcontroller vérifie le chemin, Host, HTTPS et l’origine API avant d’ouvrir `php://input`. Les tailles déclarées excessives, formats non JSON et encodages refusés sont rejetés avant lecture. La lecture restante est bornée par route : 20 Mio pour PUT/store, 48 Kio pour les admissions et diagnostics administrateur, 16 Kio pour les préférences, 8 Kio pour les récupérations, 4 Kio pour l’authentification/autres routes et 1 Kio pour les décisions client/documents/pièces. Un corps sans taille déclarée reste contrôlé à la lecture. Le PUT/store anonyme peut encore allouer jusqu’à sa borne de 20 Mio avant authentification ; il n’accorde aucun accès et sa validation métier exige ensuite la session et le CSRF. Ces contrôles applicatifs ne changent pas le buffering préalable du serveur web OVH.

Les tests CLI n’utilisent pas PHPUnit. Les tests de stockage et migration exigent un DSN de boucle locale vers un schéma **vide** nommé `reparapid_test_*`. Ils refusent une cible distante ou non vide. Ils ne suppriment aucune base existante.

```sh
php tests/ovh-php/security-test.php
node --experimental-strip-types --test tests/ovh-php/migration-export.test.mjs
php tests/ovh-php/storage-test.php
php tests/ovh-php/migration-test.php /chemin/prive/snapshot-fictif.json
```

Pour les deux dernières commandes, définir `OVH_MYSQL_TEST_DSN`, `OVH_MYSQL_TEST_USER` et `OVH_MYSQL_TEST_PASSWORD` uniquement dans l’environnement de test. Utiliser une nouvelle base vide par exécution. Le fixture D1 synthétique se génère via `tests/ovh-php/migration-fixture.mjs`, puis se convertit avec l’exporteur. Les tests de stockage prouvent les commits/rollback/savepoints, les clés étrangères, les révisions concurrentes sur deux connexions, les baux globaux et le passage d’un Store de 17 Mio. Ceux de migration vérifient les deux ateliers, la conservation des comptes et de l’historique, le refus d’une cible réutilisée et l’annulation d’un import partiel.
