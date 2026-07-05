# Admin separe

Ce dossier reste reserve au back-office admin separe.

## Role de l'admin

- verification des vendeurs
- validation ou suspension des annonces
- suivi des commandes
- suivi des paiements
- gestion des fonds bloques
- arbitrage des litiges
- liberation controlee des fonds
- statistiques d'exploitation

## Lien avec la web app

La web app principale vit deja dans `../web/`.

L'admin devra plus tard :

- partager la meme logique metier
- se brancher sur la meme base de donnees
- reutiliser des types et schemas communs depuis `../../packages/shared/`

## Etat actuel

- pas encore scaffolde
- perimetre documente dans `../../docs/`
- pret a etre code quand le noyau metier du web sera branche
