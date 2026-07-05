# Supabase / Postgres

Ce dossier sert de socle pour la vraie base de donnees du projet isole `Zeta Betail`.

## Objectif

Remplacer progressivement le stockage cookie V1 par une persistence reelle pour :

- utilisateurs
- vendeurs verifies
- produits
- photos produits
- commandes
- echeanciers
- paiements
- litiges
- decisions de liberation des fonds

## Contenu

- `migrations/0001_initial_schema.sql` : premiere base relationnelle V1

## Intention

La migration ne branche pas encore l'application.

Elle pose :

- les enums metier
- les tables principales
- les contraintes
- les indexes de base

Ensuite, on branchera l'app `Next.js` table par table, en commencant par :

1. `app_users`
2. `products`
3. `orders`
4. `order_milestones`
5. `payments`
