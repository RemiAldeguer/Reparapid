# Destinataires multiples des notifications de test

Demande du 4 décembre 2026 : ajouter les deux boîtes administrateurs de l’exploitant à la boîte de test existante pour les notifications clients et magasin, sans activer les envois aux destinataires habituels. La deuxième adresse de l’exploitant a été demandée après la publication initiale à deux destinataires.

- `MAIL_TEST_RECIPIENT` reste compatible avec une seule adresse.
- `MAIL_TEST_RECIPIENTS` accepte une chaîne CSV de 1 à 5 adresses distinctes, normalisées et dédoublonnées dans l’ordre ; taille maximale 4096 unités UTF-16.
- Une valeur absente ou strictement vide n’active pas cette variable. Toute autre valeur invalide bloque les envois, sans repli. Si le scalaire et la liste sont présents, le scalaire doit être inclus dans la liste.
- La redirection reste limitée à l’atelier principal. Le transport transmet uniquement la liste de test dans `to`, sans CC/BCC ni client supplémentaire.
- L’outbox conserve le destinataire métier prévu. Propriété, préférences, pause, compteurs, tentatives et clés d’idempotence restent inchangés. La configuration ne rejoue aucun ancien événement.
- Le DTO privé ajoute `testRecipients`, conserve `testRecipient` et affiche tous les destinataires dans le backoffice. Aucune adresse de test dans le portail ou les réponses publiques.
- Node, Worker et PHP doivent rester équivalents, avec fournisseurs simulés et données fictives dans les tests.
- La publication OVH préserve les données, dont les comptes administrateurs réels, et les secrets. Aucun changement de schéma SQL. Le domaine Resend doit être vérifié avant d’activer un expéditeur capable d’atteindre plusieurs boîtes.

Validation : tests de configuration/différentiels, livraison simulée des deux audiences, routes privées/publiques et rendu du bandeau, compilation et paquet contrôlés. Le lot est publié sur OVH, avec domaine d’expédition vérifié. L’envoi réel unique autorisé vers les deux premiers destinataires est confirmé comme livré par Resend ; aucun test réel supplémentaire vers la troisième boîte n’est inclus. [Résultats et limites](../TESTS.md).
