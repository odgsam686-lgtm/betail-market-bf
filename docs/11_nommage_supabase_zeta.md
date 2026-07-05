# Nommage Supabase Zeta

Ce document fixe les noms recommandes pour garder une separation totale entre `Nyota` et `Zeta Betail`.

## Regle principale

- ne reutiliser aucune cle, aucun bucket ni aucune base du projet `Nyota`
- creer une nouvelle organisation Supabase pour `Zeta`
- creer un nouveau projet Supabase dedie a `Zeta Betail`

## Noms recommandes

- organisation Supabase : `Zeta`
- projet Supabase production : `zeta-betail-prod`
- projet Supabase test plus tard : `zeta-betail-staging`

## Bucket Storage recommande

- bucket public images produits : `product-photos`

## Variables d'environnement attendues

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET=product-photos`

## Separation avec Nyota

- base PostgreSQL separee
- utilisateurs separes
- policies separees
- storage separe
- cles separees

## Convention projet

- marque : `Zeta`
- nom produit : `Zeta Betail`
- dossier technique actuel : `betail-market-bf/`

Le dossier pourra etre renomme plus tard si on veut, mais on le garde pour l'instant afin de ne pas casser le developpement en cours.
