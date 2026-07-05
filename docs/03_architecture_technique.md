# Architecture Technique

## Choix de depart

- vraie application web responsive
- `Next.js` avec `App Router`
- `TypeScript`
- `admin` code a part plus tard, branche a la meme logique metier
- architecture preparee pour un futur module livraison

## Structure retenue

- `apps/web/` : web app principale
- `apps/admin/` : futur back-office separe
- `packages/shared/` : schemas, types et modules partages plus tard
- `docs/` : cadrage produit et technique

## Blocs logiques

1. front web public
2. espace acheteur
3. espace vendeur
4. back-office admin separe
5. backend API commun
6. base de donnees centrale
7. prestataire de paiement
8. service de notification

## Perimetre technique V1

### Front web

- landing applicative
- catalogue
- fiches produits
- connexion
- espace acheteur
- espace vendeur
- route handlers de base

### Admin separe

- gestion vendeurs
- gestion commandes
- gestion paiements
- gestion litiges
- liberation des fonds

### Backend commun

- authentification
- autorisations
- catalogue
- commandes
- echeances
- paiements
- litiges
- notifications

## Authentification V1

La V1 codee aujourd'hui repose sur :

- une session par cookie
- deux roles applicatifs : `buyer` et `seller`
- des layouts proteges pour les espaces prives
- un `middleware` qui filtre les acces de premier niveau
- un tunnel de commande V1 avec reservation, acompte et suivi de l'echeancier

Cette couche reste simple par choix :

- elle debloque les parcours tout de suite
- elle nous laisse brancher plus tard une auth definitive
- elle garde deja la separation produit entre acheteur et vendeur

### Base de donnees

Entites principales :

- `users`
- `seller_profiles`
- `buyer_profiles`
- `products`
- `product_photos`
- `orders`
- `payment_plans`
- `payments`
- `escrow_releases`
- `disputes`
- `notifications`

## Etat actuel du code

La base applicative pose deja :

- des pages `Next.js`
- des composants React reutilisables
- des donnees mockees typees
- des routes API de base pour `products` et `orders`
- des maquettes HTML conservees dans `apps/web/mockups/`

## Contraintes V1

- pas de video
- pas de geo tracking livraison
- pas de wallet complexe
- pas de logique de credit autonome

## Evolution prevue

Plus tard, le meme socle devra servir :

- admin separe
- app livraison
- portail partenaires
- reporting avance
- modules logistiques
