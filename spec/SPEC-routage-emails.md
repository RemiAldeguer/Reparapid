# Identité et destinataires des e-mails Réparapid

Demande du 4 décembre 2026 : retirer l’ancien nom La Clinique Rétro des objets et réserver les messages clients aux clients ; les administrateurs reçoivent les messages de l’audience magasin.

- L’ancien nom par défaut du magasin principal devient `RépaRapid · Maxxi Games` dans les nouvelles notifications et lors du rendu des anciens payloads. Noms personnalisés et ateliers distincts sont préservés. Aucun contenu métier ni historique enregistré n’est réécrit.
- Sans mode test, les messages client, y compris les anciens messages sans audience explicite, sont adressés exclusivement au contact du client vérifié avant livraison. Aucune copie CC/BCC aux administrateurs.
- `MAIL_SHOP_RECIPIENTS` configure une liste privée CSV de 1 à 5 adresses distinctes, uniquement pour l’audience magasin de l’atelier principal. Normalisation, dédoublonnage dans l’ordre et limite de 4096 unités UTF-16 ; une valeur invalide bloque les envois sans repli. Absence ou chaîne strictement vide : contact magasin habituel.
- Le mode test explicite historique reste compatible et prioritaire pour les deux audiences. Sa suppression est nécessaire pour rétablir les envois clients réels. Une liste magasin invalide bloque aussi les envois lorsqu’un mode test valide existe.
- La production conserve les trois boîtes déjà autorisées comme destinataires magasin et supprime ses deux paramètres de test. La création d’un administrateur n’ajoute pas automatiquement une boîte.
- Le contact métier, les règles de propriété, la file, les révisions, les préférences et l’idempotence restent inchangés. Aucun message ancien n’est rejoué. Une liste magasin ne dispense pas de renseigner le contact public du magasin utilisé pour créer et autoriser ses notifications.
- Le DTO administrateur ajoute `shopRecipients`, avec repli sur le contact habituel. Le backoffice distingue routage normal et test ; aucune liste privée dans les réponses publiques ou le portail client.
- Node, Worker et PHP respectent le même contrat. Tests fictifs : deux audiences distinctes, legacy, test explicite, configuration invalide, isolation et absence de copies. La publication préserve base, comptes et secrets ; aucun test réel supplémentaire n’est demandé.

Résultats de validation et état de publication : [TESTS.md](../TESTS.md).
