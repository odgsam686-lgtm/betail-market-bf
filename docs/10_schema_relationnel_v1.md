# Schema Relationnel V1

## But

Cette base prepare le passage du stockage cookie V1 vers une persistence reelle dans le projet isole `Zeta Betail`.

Le schema SQL initial vit ici :

- `supabase/migrations/0001_initial_schema.sql`

## Tables principales

### Utilisateurs

- `app_users`
- `buyer_profiles`
- `seller_profiles`

On separe le coeur utilisateur des profils selon le role.

### Offre

- `products`
- `product_photos`

Le produit reste volontairement simple en V1 :

- photos seulement
- pas de video
- prix
- acompte minimum
- eligibilite au paiement echelonne

### Commande

- `orders`
- `order_milestones`
- `payments`

Le tunnel de vente passe par trois niveaux :

1. la commande
2. son echeancier
3. les paiements reels attaches aux echeances

### Confiance et arbitrage

- `escrow_releases`
- `disputes`

Ces tables soutiennent le vrai avantage metier du produit :

- fonds bloques
- liberation controlee
- litiges documentes

## Enums metier

Le schema pose deja des enums pour eviter les chaines libres sur les statuts critiques :

- `app_role`
- `verification_status`
- `product_status`
- `buyer_type`
- `payment_mode`
- `order_status`
- `escrow_status`
- `milestone_status`
- `payment_status`
- `dispute_status`
- `escrow_decision`

## Ordre de branchement recommande dans l'app

### Etape 1

- brancher `app_users`
- brancher `seller_profiles`
- brancher `buyer_profiles`

### Etape 2

- brancher `products`
- brancher `product_photos`

### Etape 3

- brancher `orders`
- brancher `order_milestones`

### Etape 4

- brancher `payments`
- brancher `escrow_releases`
- brancher `disputes`

## Ce que le schema ne couvre pas encore

- politiques RLS detaillees
- stockage d'images Supabase
- notifications
- journal d'activite complet
- logistique / livraison

## Pourquoi c'est la bonne base

Parce qu'elle suit exactement la promesse produit :

- vendeurs verifies
- catalogue photo
- reservation
- acompte
- echeancier
- fonds bloques
- arbitrage
