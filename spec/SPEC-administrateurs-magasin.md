# Évolution : administrateurs du magasin — V1

Statut : en cours, à la demande de l’utilisateur du 4 décembre 2026.

## Objectif

Le compte principal crée depuis Réglages des accès nominatifs pour l’équipe du même atelier. Il peut les désactiver, les réactiver et changer leur mot de passe. Les administrateurs supplémentaires utilisent la connexion magasin existante et gèrent les dossiers avec les droits administratifs de cet atelier. Le compte principal reste seul habilité à gérer les accès ; seuls les principaux de la plateforme conservent leurs droits SaaS existants.

Cette demande remplace le choix antérieur de ne pas proposer plusieurs administrateurs. Elle ne rétablit pas l’inscription publique de magasins.

## Contrat et interface

- Nouveau panneau **Administrateurs** dans Réglages, visible seulement lorsque `user.canManageAdmins === true`. Cette capacité provient du serveur et vaut faux si absente. La provenance principal/membre est vérifiée à chaque requête, indépendamment de l’atelier root.
- `GET /api/admin/administrators` : `{administrators, limit: 20}`. Liste du principal, puis des comptes supplémentaires du contexte. Vue `{id, name, email, enabled, isPrincipal, createdAt, updatedAt}` ; dates nulles pour le principal historique, identifiant réservé `principal`.
- `POST /api/admin/administrators` : corps exact `{name,email,password,currentPassword}`, réponse 201 `{administrator}`. Le serveur fixe UUID, atelier et rôle. Nom obligatoire de 1 à 80 caractères UTF-16, normalisé par trim, sans caractères de contrôle ; e-mail normalisé par les fonctions existantes, mot de passe conforme à la règle existante 15–128 caractères. Au plus 20 comptes supplémentaires, désactivés compris.
- `PUT /api/admin/administrators/:id` : corps exact `{enabled,currentPassword}`, réponse `{administrator}`. Une désactivation révoque immédiatement les sessions de ce compte ; une réactivation ne restaure aucune session.
- `POST /api/admin/administrators/:id/password` : corps exact `{newPassword,currentPassword}`, réponse `{ok:true}`. Révoquer les sessions du seul compte concerné.
- Chaque mutation exige la session du principal, CSRF, origine et confirmation de son mot de passe actuel, avec limite de tentatives et limiteur de hachage existants. Revalider ces gardes après calcul asynchrone du hachage avant tout commit.
- Le principal est immuable via ces nouvelles routes. Chacun conserve la possibilité de modifier son propre mot de passe via `/api/auth/password`, sans affecter un autre compte.
- Adresse e-mail unique parmi les comptes administratifs de la plateforme, principaux compris ; ne pas accepter une adresse déjà utilisée par un client du même atelier. Réserver aussi les adresses des membres de cet atelier lors d’une création d’accès client. La réservation administrative reste globale lors de la création d’un autre atelier. Les espaces clients distincts continuent de pouvoir utiliser une même adresse dans leurs ateliers respectifs.
- Aucune invitation ni transmission automatique de mot de passe par e-mail. Les secrets ne figurent ni dans les réponses, ni dans les journaux, ni dans le stockage navigateur ou les sauvegardes métier.

## Architecture et déploiement

Ajouter deux tables globales `staff_admins` et `staff_sessions` pour Node/D1, et leurs équivalents `rp_staff_admins` / `rp_staff_sessions` pour PHP/MySQL. Elles portent explicitement l’atelier (`root` ou UUID), l’identité du membre et une clé étrangère composite de session vers ce membre. Elles ne sont pas préfixées par le lexer d’atelier. L’adresse globale sert également à router la connexion vers l’atelier approprié.

Les tables et sessions historiques du principal restent intactes. Aucun membre ne reçoit une session historique `admin_id=1`. Les jetons restent opaques, cookies et CSRF inchangés ; durée maximale huit heures, inactivité trente minutes, dix sessions par compte. Une session membre doit toujours retrouver un compte actif du même atelier, y compris dans les gardes SQL atomiques D1. Le routage des cookies recherche les sessions supplémentaires dans leur table globale ou dans un index SaaS maintenu avec les deux familles de sessions. Si cet index est utilisé, sa purge doit préserver les autres comptes actifs. Les deux approches doivent vérifier l’atelier, l’expiration et le statut du membre sans élévation de rôle.

Node, Worker et PHP doivent implémenter le même contrat. Les comptes restent indépendants du `Store` et de ses restaurations. Les outils de transfert de comptes doivent reconnaître les nouvelles tables, sans transférer de sessions.

Production OVH : création additive des deux tables vides, vérification de leur structure et des données existantes, puis nouvelle release avec configuration privée reconduite. Ne pas traiter les deux DDL MySQL comme une transaction commune. Préserver notamment le mot de passe principal récemment réinitialisé, la base active, les sessions clientes, Resend et le routage de test. Ne créer aucun nouveau compte réel pour la recette. Ne pas publier le Worker historique, qui reste une redirection.

## Vérification

Tests avant implémentation puis succès ciblés : création et connexion, rôle et atelier, validation stricte, adresse déjà utilisée, limite, mot de passe principal incorrect, refus d’un membre/client/anonyme, CSRF/origine, impossibilité de cibler le principal ou un autre atelier, révocation après désactivation/reset, changement de son propre mot de passe, concurrence entre hachage et commit, gardes de sauvegarde/dossiers et absence de fuite dans réponses/exports. Les tests emploient des bases temporaires et des identités fictives.

Commandes de recette : `npm test`, `npm run build`, `PHP_BINARY=/chemin/php npm run test:ovh-php`. Vérifier l’interface sur ordinateur et mobile, erreurs et attente réseau, affichage réservé au principal et déconnexion des sessions de recette. Après publication autorisée, vérifier les octets servis, les API anonymes et la conservation des données ; aucun nouveau compte de production n’est nécessaire.

## Limites de V1

Pas de rôle métier configurable, de délégation de gestion des comptes, de suppression définitive, de changement d’adresse, de création d’atelier, d’invitation par e-mail ou de réinitialisation publique. Les dialogues dédiés attendent la réponse API avant de se fermer ; ils n’utilisent pas la confirmation synchrone du Store pour une mutation réseau.
